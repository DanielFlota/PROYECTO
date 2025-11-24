import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaHome, FaHeart, FaPlusCircle, FaSignOutAlt, FaUserCircle, FaEnvelope, FaStore } from 'react-icons/fa';

import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import CurrencySelector from './CurrencySelector';

function Navbar({ isLoggedIn, usuario, onLogout }) {
  const location = useLocation();

  return (
    <AppBar position="static" color="primary">
      <Toolbar>
        {/* Logo con Icono */}
        <Button component={Link} to="/" color="inherit" sx={{ mr: 2, textTransform: 'none', '&:hover': { bgcolor: 'transparent' } }}>
          <FaStore size={24} style={{ marginRight: 8 }} />
          <Typography variant="h6" component="div">
            CollectionPlace
          </Typography>
        </Button>

        <Box sx={{ flexGrow: 1 }} /> {/* This creates space between logo and nav items */}

        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
          {/* Link Inicio (Siempre visible) */}
          <Button
            component={Link}
            to="/"
            color="inherit"
            sx={{
              mr: 1,
              bgcolor: location.pathname === '/' ? 'rgba(255,255,255,0.2)' : 'transparent',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' }
            }}
          >
            <FaHome style={{ marginRight: 6 }} /> Inicio
          </Button>

          {isLoggedIn ? (
            <>
              {/* Mensajes */}
              <Button component={Link} to="/mis-mensajes" color="inherit" sx={{ mr: 1 }}>
                <FaEnvelope style={{ marginRight: 6 }} /> Mensajes
              </Button>

              {/* Favoritos */}
              <Button component={Link} to="/mis-favoritos" color="inherit" sx={{ mr: 1 }}>
                <FaHeart style={{ marginRight: 6 }} /> Favoritos
              </Button>

              <CurrencySelector />
              
              {/* Perfil (Usuario) */}
              <Button 
                component={Link} 
                to={`/perfil/${usuario?.id}`} 
                color="inherit" 
                sx={{ mr: 1 }}
                title="Ver mi perfil"
              >
                <FaUserCircle style={{ marginRight: 6 }} /> {usuario ? usuario.email.split('@')[0] : 'Usuario'}
              </Button>
              
              {/* Botón Publicar (Destacado) */}
              <Button component={Link} to="/publicar" variant="contained" color="secondary" sx={{ mr: 1 }}>
                <FaPlusCircle style={{ marginRight: 6 }} /> Vender
              </Button>
              
              {/* Salir */}
              <IconButton onClick={onLogout} color="inherit" title="Cerrar Sesión">
                <FaSignOutAlt />
              </IconButton>
            </>
          ) : (
            <>
              <CurrencySelector />
              <Button component={Link} to="/login" color="inherit" sx={{ mr: 1 }}>
                Ingresar
              </Button>
              <Button component={Link} to="/registro" variant="contained" color="secondary" sx={{ mr: 1 }}>
                Registrarse
              </Button>
            </>
          )}
        </Box>
        {/* Potencialmente agregar un menú de hamburguesa para móviles aquí si es necesario */}
      </Toolbar>
    </AppBar>
  );
}

export default Navbar;