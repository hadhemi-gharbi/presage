"""Work out what an action would change, without saving anything.

The action really runs inside a transaction, the result is read, then everything is rolled back.
"""

import hashlib
import json

from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from rest_framework.decorators import action
from rest_framework.exceptions import APIException
from rest_framework.request import override_method
from rest_framework.response import Response


def _plain(data):
    """Evaluates querysets and serializers now, while the simulated rows still exist."""
    return json.loads(json.dumps(data, cls=DjangoJSONEncoder))


def fingerprint(data):
    """Short identity of a state, to notice that it moved between the preview and the confirmation."""
    return hashlib.sha256(json.dumps(data, sort_keys=True, cls=DjangoJSONEncoder).encode()).hexdigest()[:16]


def foresee(act, read, using=None):
    """Runs act(), reads the state it leaves with read(), and undoes it all."""
    with transaction.atomic(using=using):
        act()
        after = _plain(read())
        transaction.set_rollback(True, using=using)
    return after


class Moved(APIException):
    status_code = 409
    default_code = "moved"
    default_detail = "The data changed since the preview. Look again before confirming."


class ForeseeDestroyMixin:
    """Adds POST {detail}/foresee-destroy/ to a ModelViewSet. Put it before ModelViewSet.

    Write foresee_state(): everything the page shows that the deletion could touch.
    """

    def foresee_state(self):
        raise NotImplementedError("Return the state the page shows, as plain data.")

    @action(detail=True, methods=["post"], url_path="foresee-destroy")
    def foresee_destroy(self, request, *args, **kwargs):
        with override_method(self, request, "DELETE") as as_delete:  # same rights as the real deletion
            self.check_permissions(as_delete)
            instance = self.get_object()
        before = _plain(self.foresee_state())
        after = foresee(lambda: self.perform_destroy(instance), self.foresee_state)
        return Response({"after": after, "seen": fingerprint(before)})

    def destroy(self, request, *args, **kwargs):
        seen = request.headers.get("X-Presage-Seen")
        with transaction.atomic():
            instance = self.get_object()
            if seen and seen != fingerprint(_plain(self.foresee_state())):
                raise Moved()
            self.perform_destroy(instance)
        return Response(status=204)
