import React from 'react';
import { Link as RouterLink } from 'react-router-dom'; // Use RouterLink for clarity
import { useFavoritos } from '../context/FavoritosContext'; 
import { useCurrency } from '../context/CurrencyContext';
import { FaHeart, FaRegHeart } from 'react-icons/fa';

import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import { CardActionArea } from '@mui/material';

const API_URL = 'http://localhost:4000';

function ArticuloCard({ articulo }) {
  
  const { favoritos, toggleFavorito } = useFavoritos();
  const { formatPrice } = useCurrency(); // Get the formatPrice function
  const esFavorito = favoritos.has(articulo.id);

  const imageUrl = articulo.url_portada 
    ? `${API_URL}${articulo.url_portada}` 
    : `https://via.placeholder.com/300x200?text=${articulo.categoria}`;

  const handleToggleFavorito = (e) => {
    e.stopPropagation();
    e.preventDefault();
    toggleFavorito(articulo.id); 
  };

  return (
    <Card 
      sx={{ 
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative', 
        borderRadius: 2,
        transition: '0.3s',
        '&:hover': {
          boxShadow: 6,
        }
      }}
      elevation={2}
    >
      <IconButton 
        onClick={handleToggleFavorito}
        size="small"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          backgroundColor: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(4px)',
          '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
          },
          zIndex: 2,
          color: esFavorito ? 'error.main' : 'text.secondary',
        }}
      >
        {esFavorito ? <FaHeart /> : <FaRegHeart />}
      </IconButton>
      
      <CardActionArea 
        component={RouterLink} 
        to={`/articulo/${articulo.id}`}
        sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}
      >
        <CardMedia
          component="img"
          height="200"
          image={imageUrl}
          alt={articulo.titulo}
        />
        <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
          <Typography 
            variant="h6" 
            component="div"
            title={articulo.titulo}
            sx={{
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              '-webkit-line-clamp': '2',
              '-webkit-box-orient': 'vertical',
              minHeight: { xs: '3rem', md: '3.5rem' } // Reserve space for two lines
            }}
          >
            {articulo.titulo}
          </Typography>
          
          <Typography variant="h5" fontWeight="bold" color="secondary.main" sx={{ my: 1 }}>
            {formatPrice(articulo.precio)}
          </Typography>
          
          <Box sx={{ mt: 'auto', pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
            <Typography variant="body2" color="text.secondary">
              Vendido por:{' '}
              <Typography 
                component="span"
                variant="body2"
                sx={{fontWeight: 'bold', color: 'primary.main'}}
              >
                {articulo.vendedor_nombre}
              </Typography>
            </Typography>
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export default ArticuloCard;