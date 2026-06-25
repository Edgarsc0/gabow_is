from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import get_user_model
from .serializers import UserSerializer

User = get_user_model()

@api_view(['POST'])
@permission_classes([AllowAny])
def google_login(request):
    data = request.data
    email = data.get('email')
    google_id = data.get('google_id')
    name = data.get('name', '')
    image = data.get('image', '')

    if not email:
        return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)

    # Buscar usuario por google_id o email
    user = User.objects.filter(google_id=google_id).first()
    if not user:
        user = User.objects.filter(email=email).first()
        
    if user:
        # Actualizar datos si es necesario
        if not user.google_id:
            user.google_id = google_id
            user.save()
        serializer = UserSerializer(user)
        return Response(serializer.data, status=status.HTTP_200_OK)
    else:
        # Crear nuevo usuario
        # Se genera un username a partir del email si no se proporciona
        username = email.split('@')[0]
        # Asegurar username único
        base_username = username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1
            
        user = User.objects.create_user(
            username=username,
            email=email,
            google_id=google_id,
            first_name=name,
            image=image
        )
        serializer = UserSerializer(user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
