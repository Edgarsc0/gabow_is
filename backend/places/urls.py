from rest_framework.routers import DefaultRouter

from .views import EdificioViewSet, LugarViewSet, PisoViewSet

router = DefaultRouter()
router.register("lugares", LugarViewSet, basename="lugar")
router.register("edificios", EdificioViewSet, basename="edificio")
router.register("pisos", PisoViewSet, basename="piso")

urlpatterns = router.urls
