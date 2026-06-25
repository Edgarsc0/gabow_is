from django.db import models


class Lugar(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(unique=True)
    perimetro = models.JSONField()
    centro_lng = models.FloatField()
    centro_lat = models.FloatField()
    zoom = models.FloatField(default=18.8)
    bearing = models.FloatField(default=0)
    min_zoom = models.FloatField(default=17.8)

    def __str__(self):
        return self.nombre


class Edificio(models.Model):
    lugar = models.ForeignKey(Lugar, related_name="edificios", on_delete=models.CASCADE)
    nombre = models.CharField(max_length=120)
    color = models.CharField(max_length=7, default="#dc2626")
    coordenadas = models.JSONField()
    creado_por = models.CharField(max_length=255, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.nombre} ({self.lugar.slug})"


class Piso(models.Model):
    edificio = models.ForeignKey(Edificio, related_name="pisos", on_delete=models.CASCADE)
    nombre = models.CharField(max_length=120)
    # Cada cuadro: {id, lng, lat, size, rotation, text}
    cuadros = models.JSONField(default=list)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.nombre} ({self.edificio.nombre})"
