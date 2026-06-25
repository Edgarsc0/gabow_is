from django.contrib import admin

from .models import Edificio, Lugar, Piso

admin.site.register(Lugar)
admin.site.register(Edificio)
admin.site.register(Piso)
