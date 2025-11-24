import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import ArticuloCard from '../components/ArticuloCard'; 

import { 
  Box, 
  Typography, 
  TextField, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Grid, 
  CircularProgress, 
  Alert, 
  Paper,
  Button,
  Container,
  InputAdornment,
  IconButton
} from '@mui/material';
import { FaSearch, FaTag, FaMagic } from 'react-icons/fa'; // Added FaTag and FaMagic

function HomePage({ usuario }) { 
  
  const [articulos, setArticulos] = useState([]); 
  const [loading, setLoading] = useState(true);   
  const [error, setError] = useState(null);       
  const [searchTerm, setSearchTerm] = useState('');
  const [categoria, setCategoria] = useState(''); 
  const [condicion, setCondicion] = useState(''); 

  useEffect(() => {
    const fetchArticulos = async () => {
      try {
        setLoading(true);
        const params = {
            search: searchTerm || undefined, 
            categoria: categoria || undefined,
            condicion: condicion || undefined
        };
        const respuesta = await axios.get('http://localhost:4000/api/articulos', { params });
        setArticulos(respuesta.data); 
        setError(null);
      } catch (err) {
        console.error('Error al cargar artículos:', err);
        setError('No se pudieron cargar los artículos.');
      } finally {
        setLoading(false); 
      }
    };
    const delayDebounce = setTimeout(() => {
        fetchArticulos();
    }, 500); 
    return () => clearTimeout(delayDebounce);
  }, [searchTerm, categoria, condicion]); 

  const handleCategoriaChange = (e) => {
    setCategoria(e.target.value);
  };
  
  const handleCondicionChange = (e) => {
    setCondicion(e.target.value);
  };

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center" sx={{ mb: 4, fontWeight: 'bold' }}>
        {usuario ? `¡Bienvenido, ${usuario.nombre_usuario || usuario.email.split('@')[0]}!` : '¡Bienvenido!'}
        <br />
        A tu lugar de coleccionables preferido.
      </Typography>

      {/* --- V2 PANEL DE BÚSQUEDA Y FILTROS --- */}
      <Paper elevation={3} sx={{ p: {xs: 2, md: 3}, mb: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom align="center" fontWeight="bold">
          Busca tu Próximo Tesoro
        </Typography>
        <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
                <TextField
                    fullWidth
                    label="Buscar por Título"
                    variant="outlined"
                    placeholder="ej. Funko Pop Spiderman"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)} 
                    InputProps={{
                        endAdornment: (
                        <InputAdornment position="end">
                            <IconButton>
                                <FaSearch />
                            </IconButton>
                        </InputAdornment>
                        ),
                    }}
                />
            </Grid>
            <Grid item xs={12} sm={6} md={2.5}>
                <FormControl fullWidth variant="filled"> {/* Changed to filled */}
                    <InputLabel>Categoría</InputLabel>
                    <Select
                        value={categoria}
                        onChange={handleCategoriaChange}
                        label="Categoría"
                        startAdornment={ // Added startAdornment
                            <InputAdornment position="start">
                                <FaTag />
                            </InputAdornment>
                        }
                    >
                        <MenuItem value="">Todas</MenuItem> 
                        <MenuItem value="Figuras">Figuras</MenuItem>
                        <MenuItem value="Cartas">Cartas (TCG)</MenuItem>
                        <MenuItem value="Comics">Cómics</MenuItem>
                        <MenuItem value="Monedas">Monedas</MenuItem>
                        <MenuItem value="Otro">Otro</MenuItem>
                    </Select>
                </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={2.5}>
                <FormControl fullWidth variant="filled"> {/* Changed to filled */}
                <InputLabel>Condición</InputLabel>
                    <Select 
                        value={condicion} 
                        onChange={handleCondicionChange} 
                        label="Condición"
                        startAdornment={ // Added startAdornment
                            <InputAdornment position="start">
                                <FaMagic />
                            </InputAdornment>
                        }
                    >
                        <MenuItem value="">Todas</MenuItem> 
                        <MenuItem value="Mint">Mint (Perfecto)</MenuItem>
                        <MenuItem value="Near Mint">Near Mint (Casi perfecto)</MenuItem>
                        <MenuItem value="Usado">Usado</MenuItem>
                        <MenuItem value="Dañado">Dañado</MenuItem>
                    </Select>
                </FormControl>
            </Grid>
            <Grid item xs={12} md={1}>
                <Button variant="outlined" onClick={() => { setSearchTerm(''); setCategoria(''); setCondicion(''); }}>
                    Limpiar
                </Button>
            </Grid>
        </Grid>
      </Paper>
      {/* --- FIN DEL PANEL --- */}


      {/* El grid de artículos */}
      <Box>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
          </Box>
        )}
        
        {!loading && error && (
          <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>
        )}

        {!loading && !error && articulos.length === 0 && (
          <Alert severity="info" sx={{ mt: 4 }}>
            No se encontraron resultados para esta combinación de filtros.
          </Alert>
        )}
        
        <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5 }}>
          {!loading && !error && articulos.map((articulo) => (
              <Box 
                key={articulo.id} 
                sx={{ 
                  p: 1.5, 
                  width: { xs: '100%', sm: '50%', md: '33.333%', lg: '25%' },
                  display: 'flex',
                  alignItems: 'stretch'
                }}
              >
                  <ArticuloCard articulo={articulo} />
              </Box>
          ))}
        </Box>
      </Box>
    </Container>
  );
}

export default HomePage;