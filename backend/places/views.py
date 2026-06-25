from rest_framework.permissions import AllowAny
from rest_framework.viewsets import ModelViewSet

from .models import Edificio, Lugar, Piso
from .serializers import EdificioSerializer, LugarSerializer, PisoSerializer


class LugarViewSet(ModelViewSet):
    queryset = Lugar.objects.all()
    serializer_class = LugarSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"


class EdificioViewSet(ModelViewSet):
    serializer_class = EdificioSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Edificio.objects.all()
        lugar_slug = self.request.query_params.get("lugar")
        if lugar_slug:
            queryset = queryset.filter(lugar__slug=lugar_slug)
        return queryset


class PisoViewSet(ModelViewSet):
    serializer_class = PisoSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Piso.objects.all()
        edificio_id = self.request.query_params.get("edificio")
        if edificio_id:
            queryset = queryset.filter(edificio_id=edificio_id)
        return queryset
