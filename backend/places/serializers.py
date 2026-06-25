from rest_framework import serializers

from .models import Edificio, Lugar, Piso


class PisoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Piso
        fields = ("id", "edificio", "nombre", "cuadros", "creado_en", "actualizado_en")
        read_only_fields = ("id", "creado_en", "actualizado_en")


class EdificioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Edificio
        fields = ("id", "lugar", "nombre", "color", "coordenadas", "creado_por", "creado_en")
        read_only_fields = ("id", "creado_en")


class LugarSerializer(serializers.ModelSerializer):
    edificios = EdificioSerializer(many=True, read_only=True)

    class Meta:
        model = Lugar
        fields = (
            "id",
            "nombre",
            "slug",
            "perimetro",
            "centro_lng",
            "centro_lat",
            "zoom",
            "bearing",
            "min_zoom",
            "edificios",
        )
