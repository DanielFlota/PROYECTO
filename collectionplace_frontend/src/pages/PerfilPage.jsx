import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import ArticuloCard from '../components/ArticuloCard';
import { 
    Container, 
    Box, 
    Typography, 
    Grid, 
    Paper, 
    Avatar, 
    Button, 
    Rating, 
    Divider,
    CircularProgress,
    Alert,
    Stack,
    Tabs,
    Tab
} from '@mui/material';

const API_URL = 'http://localhost:4000';

function PerfilPage({ usuario }) {
  const { id } = useParams();
  const [perfil, setPerfil] = useState(null);
  const [articulosVenta, setArticulosVenta] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    const fetchDatosPerfil = async () => {
      try {
        setLoading(true);
        const resPerfil = await axios.get(`${API_URL}/api/usuarios/${id}/perfil`);
        setPerfil(resPerfil.data);
        const resArticulos = await axios.get(`${API_URL}/api/articulos`);
        const misArticulos = resArticulos.data.filter(a => a.vendedor_id === parseInt(id));
        setArticulosVenta(misArticulos);
        setError(null);
      } catch (err) {
        setError("No se pudo cargar el perfil.");
      } finally {
        setLoading(false);
      }
    };
    fetchDatosPerfil();
  }, [id]);
  
  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;
  if (error) return <Container sx={{py: 5}}><Alert severity="error">{error}</Alert></Container>;
  if (!perfil) return null;

  const esMiPerfil = usuario && usuario.id === parseInt(id);

  function TabPanel(props) {
    const { children, value, index, ...other } = props;
    return (
      <div role="tabpanel" hidden={value !== index} {...other}>
        {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
      </div>
    );
  }

  return (
    <Container sx={{ py: 4 }}>
        <Box sx={{
            height: '250px',
            bgcolor: 'primary.light',
            backgroundImage: perfil.url_banner ? `url(${API_URL}${perfil.url_banner})` : 'linear-gradient(to right, #2c3e50, #4ca1af)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderRadius: 2,
            mb: -10
          }}
        />
      <Grid container spacing={4} sx={{ position: 'relative' }}>

        {/* --- COLUMNA IZQUIERDA: PERFIL --- */}
        <Grid item xs={12} md={4}>
            <Paper elevation={4} sx={{ p: 2, textAlign: 'center' }}>
                <Avatar 
                    src={perfil.url_foto_perfil ? `${API_URL}${perfil.url_foto_perfil}` : undefined}
                    sx={{ width: 120, height: 120, border: '4px solid white', bgcolor: 'grey.300', margin: '-80px auto 16px' }}
                />
                <Typography variant="h5" component="h1" fontWeight="bold">{perfil.nombre_usuario}</Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                    Miembro desde: {new Date(perfil.fecha_creacion).toLocaleDateString()}
                </Typography>
                <Box sx={{ my: 2 }}>
                    <Rating name="read-only" value={perfil.reputacion_score || 0} readOnly precision={0.5} />
                    <Typography variant="caption" display="block">{perfil.total_valoraciones || 0} valoraciones</Typography>
                </Box>
                <Divider sx={{ my: 2 }} />
                <Typography variant="h6" align="left" gutterBottom>Sobre mí</Typography>
                <Typography variant="body2" align="left" sx={{whiteSpace: 'pre-wrap'}}>{perfil.biografia || "Este usuario no ha escrito una biografía aún."}</Typography>
                {esMiPerfil && (
                    <Button component={Link} to="/perfil/editar" variant="contained" sx={{ mt: 3 }} fullWidth>Editar Perfil</Button>
                )}
            </Paper>
        </Grid>

        {/* --- COLUMNA DERECHA: TABS --- */}
        <Grid item xs={12} md={8}>
          <Paper elevation={4}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tabs value={tabValue} onChange={handleTabChange} variant="fullWidth">
                    <Tab label={`Artículos en Venta (${articulosVenta.length})`} />
                    <Tab label={`Reseñas (${perfil.ultimas_calificaciones?.length || 0})`} />
                </Tabs>
            </Box>
            <TabPanel value={tabValue} index={0}>
                {articulosVenta.length > 0 ? (
                    <Stack direction="row" spacing={2} sx={{ overflowX: 'auto', p: 2 }}>
                        {articulosVenta.map(articulo => (
                            <Box key={articulo.id} sx={{ width: {xs: 220, sm: 250}, minWidth: {xs: 220, sm: 250} }}>
                                <ArticuloCard articulo={articulo} />
                            </Box>
                        ))}
                    </Stack>
                ) : (
                    <Alert severity="info" sx={{m:2}}>Este usuario no tiene artículos activos en venta.</Alert>
                )}
            </TabPanel>
            <TabPanel value={tabValue} index={1}>
                <Stack spacing={2} sx={{ p: 2 }}>
                    {perfil.ultimas_calificaciones && perfil.ultimas_calificaciones.length > 0 ? (
                        perfil.ultimas_calificaciones.map((review, index) => (
                            <Paper key={index} variant="outlined" sx={{ p: 2 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography variant="subtitle1" fontWeight="bold">{review.autor}</Typography>
                                    <Typography variant="caption" color="text.secondary">{new Date(review.fecha_creacion).toLocaleDateString()}</Typography>
                                </Box>
                                <Rating value={review.puntuacion} readOnly size="small" sx={{ my: 0.5 }} />
                                <Typography variant="body2">{review.comentario}</Typography>
                            </Paper>
                        ))
                    ) : (
                        <Alert severity="info">Aún no hay reseñas.</Alert>
                    )}
                </Stack>
            </TabPanel>
          </Paper>
        </Grid>

      </Grid>
    </Container>
  );
}

export default PerfilPage;