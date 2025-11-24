import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

// 1. Crear el Contexto
const FavoritosContext = createContext();

// 2. Hook personalizado para usar el contexto fácilmente
export function useFavoritos() {
  return useContext(FavoritosContext);
}

// 3. Crear el "Proveedor" que envolverá la app
export function FavoritosProvider({ children }) {
  const [favoritos, setFavoritos] = useState(new Set()); // Usamos un Set para búsquedas rápidas

  const API_URL = 'http://localhost:4000';

  // Función para cargar los favoritos del usuario al iniciar sesión
  const fetchFavoritos = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const respuesta = await axios.get(`${API_URL}/api/mis-favoritos`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      // Creamos un Set solo con los IDs de los artículos
      const idsFavoritos = new Set(respuesta.data.map(item => item.id));
      setFavoritos(idsFavoritos);
    } catch (error) {
      console.error("Error al cargar favoritos:", error);
    }
  };
  
  // Función para AÑADIR/QUITAR un favorito (el "toggle")
  const toggleFavorito = async (articuloId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert("Debes iniciar sesión para añadir a favoritos.");
      return;
    }

    try {
      // Llamamos al backend para que haga el cambio en la BD
      const respuesta = await axios.post(
        `${API_URL}/api/articulos/${articuloId}/favorito`, 
        {}, // No necesita body
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      // Actualizamos el estado global INMEDIATAMENTE (sin recargar)
      setFavoritos(prevFavoritos => {
        const nuevosFavoritos = new Set(prevFavoritos);
        if (respuesta.data.estado === 'añadido') {
          nuevosFavoritos.add(articuloId);
        } else {
          nuevosFavoritos.delete(articuloId);
        }
        return nuevosFavoritos;
      });

    } catch (error) {
      console.error("Error al 'togglear' favorito:", error);
    }
  };

  // Función para limpiar los favoritos al cerrar sesión
  const limpiarFavoritos = () => {
    setFavoritos(new Set());
  };

  // Verificamos el token al cargar el Proveedor por primera vez
  useEffect(() => {
    fetchFavoritos();
  }, []);

  // Los valores que compartiremos con toda la app
  const value = {
    favoritos,       // El Set con los IDs
    toggleFavorito,  // La función para añadir/quitar
    fetchFavoritos,  // La función para cargar al loguear
    limpiarFavoritos // La función para limpiar al desloguear
  };

  return (
    <FavoritosContext.Provider value={value}>
      {children}
    </FavoritosContext.Provider>
  );
}