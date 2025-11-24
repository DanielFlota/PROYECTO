import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode'; 
import { FavoritosProvider, useFavoritos } from './context/FavoritosContext'; 
import Navbar from './components/Navbar'; 
import { Container } from '@mui/material';

// Importaciones de páginas
import HomePage from './pages/HomePage';
import Login from './pages/Login';
import Registro from './pages/Registro';
import PublicarArticulo from './pages/PublicarArticulo';
import ArticuloDetalle from './pages/ArticuloDetalle';
import MisFavoritos from './pages/MisFavoritos'; 
import InboxPage from './pages/InboxPage';
import ConversacionPage from './pages/ConversacionPage';
import EditarArticulo from './pages/EditarArticulo';
import PerfilPage from './pages/PerfilPage';
import EditarPerfil from './pages/EditarPerfil';
import ActivityPage from './pages/ActivityPage';

// Separamos AppContent para poder usar el hook 'useFavoritos'
function AppContent() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [usuario, setUsuario] = useState(null); 
  const navigate = useNavigate(); 
  const { fetchFavoritos, limpiarFavoritos } = useFavoritos();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decodedToken = jwtDecode(token); 
        setUsuario(decodedToken.usuario); 
        setIsLoggedIn(true);
      } catch (error) {
        console.error("Error al decodificar token:", error);
        localStorage.removeItem('token');
      }
    }
  }, []); 

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    setUsuario(null); 
    limpiarFavoritos(); 
    navigate('/login'); 
  };

  const handleLoginSuccess = () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decodedToken = jwtDecode(token); 
        setUsuario(decodedToken.usuario); 
        setIsLoggedIn(true);
        fetchFavoritos(); 
        navigate('/'); 
      } catch (error) {
        console.error("Error al decodificar token:", error);
        handleLogout();
      }
    }
  };

  return (
    <div className="App">
      
      <Navbar 
        isLoggedIn={isLoggedIn} 
        usuario={usuario} 
        onLogout={handleLogout} 
      />

      <Container component="main" sx={{ py: 4 }}>
        <Routes>
          <Route 
            path="/" 
            element={
              <HomePage 
                isLoggedIn={isLoggedIn} 
                usuario={usuario} 
                onLogout={handleLogout} 
              />
            } 
          />
          <Route 
            path="/login" 
            element={
              !isLoggedIn ? 
              <Login onLoginSuccess={handleLoginSuccess} /> : 
              <Navigate to="/" />
            } 
          />
          <Route 
            path="/registro" 
            element={
              !isLoggedIn ? 
              <Registro /> : 
              <Navigate to="/" />
            } 
          />
          <Route
            path="/publicar"
            element={
              isLoggedIn ?
              <PublicarArticulo /> :
              <Navigate to="/login" /> 
            }
          />
          <Route 
            path="/articulo/:id" 
            element={<ArticuloDetalle isLoggedIn={isLoggedIn} usuario={usuario} />} 
          />
          <Route
            path="/mis-favoritos"
            element={
              isLoggedIn ?
              <MisFavoritos /> :
              <Navigate to="/login" />
            }
          />
          <Route
            path="/mis-mensajes"
            element={
              isLoggedIn ?
              <InboxPage /> :
              <Navigate to="/login" />
            }
          />
          <Route
            path="/conversacion/:id"
            element={
              isLoggedIn ?
              <ConversacionPage usuario={usuario} /> :
              <Navigate to="/login" />
            }
          />
          <Route
            path="/articulo/:id/editar"
            element={
              isLoggedIn ?
              <EditarArticulo /> :
              <Navigate to="/login" />
            }
          />
          <Route
            path="/perfil/:id" 
            element={<PerfilPage usuario={usuario} />}
          />
          <Route
            path="/perfil/editar"
            element={
              isLoggedIn ?
              <EditarPerfil usuario={usuario} /> : // Pasamos el usuario actual
              <Navigate to="/login" />
            }
          />
          <Route
            path="/mi-actividad"
            element={
              isLoggedIn ?
              <ActivityPage usuario={usuario} /> : // Pasamos usuario
              <Navigate to="/login" />
            }
          />
        </Routes>
      </Container>
    </div>
  );
}

// Envolvemos AppContent con el Proveedor (Sin cambios)
function App() {
  return (
    <FavoritosProvider>
      <AppContent />
    </FavoritosProvider>
  );
}

export default App;