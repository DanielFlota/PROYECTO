import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useFavoritos } from '../context/FavoritosContext';
import ArticuloCard from '../components/ArticuloCard';
import { Container, Typography, Grid, Box, CircularProgress, Alert } from '@mui/material';

function MisFavoritos() {
  const [articulos, setArticulos] = useState([]);
  const [loading, setLoading] = useState(true);
  const { favoritos } = useFavoritos();

  useEffect(() => {
    const fetchArticulosFavoritos = async () => {
      if (favoritos.size === 0) {
        setLoading(false);
        setArticulos([]);
        return;
      }
      
      setLoading(true);
      const token = localStorage.getItem('token');
      try {
        const respuesta = await axios.get('http://localhost:4000/api/mis-favoritos', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setArticulos(respuesta.data);
      } catch (error) {
        console.error("Error al cargar artículos favoritos:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchArticulosFavoritos();
  }, [favoritos]);

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Mis Artículos Favoritos
      </Typography>
      
      <Box sx={{ mt: 4 }}>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
            <CircularProgress />
          </Box>
        )}
        
        {!loading && articulos.length === 0 && (
          <Alert severity="info">Aún no has guardado ningún artículo en tus favoritos.</Alert>
        )}
        
        <Grid container spacing={3} alignItems="stretch">
          {!loading && articulos.map((articulo) => (
            <Grid item key={articulo.id} xs={12} sm={6} md={4} lg={3}>
              <ArticuloCard articulo={articulo} />
            </Grid>
          ))}
        </Grid>
      </Box>
    </Container>
  );
}

export default MisFavoritos;