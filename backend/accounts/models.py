from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    google_id = models.CharField(max_length=255, unique=True, null=True, blank=True)
    image = models.URLField(max_length=1000, null=True, blank=True)

    def __str__(self):
        return self.email or self.username
