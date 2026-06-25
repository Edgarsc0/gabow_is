from django.urls import path
from . import views

urlpatterns = [
    path('google-login/', views.google_login, name='google_login'),
]
