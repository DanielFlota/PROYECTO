import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import axios from 'axios';
import QASeccion from '../components/QASeccion'; 
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { 
    Container, 
    Grid, 
    Typography, 
    Box, 
    Paper, 
    Button, 
    Divider, 
    CircularProgress, 
    Alert,
    Stack,
    Chip,
    Avatar,
    Link,
    CardMedia
} from '@mui/material';
import { FaEdit, FaTrash, FaShippingFast, FaComments, FaCheckCircle } from 'react-icons/fa';
import { useCurrency } from '../context/CurrencyContext';

const API_URL = 'http://localhost:4000';

function ArticuloDetalle({ isLoggedIn, usuario }) { 
  const { id } = useParams(); 
  const navigate = useNavigate(); 
  const { formatPrice } = useCurrency();

  const [articulo, setArticulo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imagenSeleccionada, setImagenSeleccionada] = useState('');
  
  const [pagoExitoso, setPagoExitoso] = useState(false); 
  const [compraInfo, setCompraInfo] = useState(null); 

  useEffect(() => {
    const fetchArticulo = async () => {
      try {
        setLoading(true);
        const respuesta = await axios.get(`${API_URL}/api/articulos/${id}`);
        setArticulo(respuesta.data); 
        if (respuesta.data.imagenes && respuesta.data.imagenes.length > 0) {
            setImagenSeleccionada(`${API_URL}${respuesta.data.imagenes[0].url_imagen}`);
        } else {
            setImagenSeleccionada(`${API_URL}${respuesta.data.url_portada}`);
        }
        setError(null);
      } catch {
        setError('Artículo no encontrado o no disponible.');
      } finally {
        setLoading(false);
      }
    };
    fetchArticulo();
  }, [id]); 

  useEffect(() => {
    if (isLoggedIn && usuario) {
        const verificarCompra = async () => {
            const token = localStorage.getItem('token');
            try {
                const res = await axios.get(`${API_URL}/api/transacciones/verificar-compra/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
                setCompraInfo(res.data); 
            } catch { /* Silently fail */ }
        };
        verificarCompra();
    }
  }, [id, isLoggedIn, usuario, pagoExitoso]); 

  // Handlers would have their full logic here in a real scenario
  const handleContactarVendedor = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/api/conversaciones/iniciar`, 
        { articulo_id: id },
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      
      if (response.data && response.data.conversacion_id) {
        navigate(`/conversacion/${response.data.conversacion_id}`);
      }
    } catch (err) {
      console.error('Error al iniciar conversación:', err);
      setError('No se pudo iniciar la conversación. Inténtalo de nuevo más tarde.');
    }
  };
  const handleEliminarArticulo = async () => { console.log("Deleting article..."); };
  const handleGenerarEnvio = async () => { console.log("Generating shipment..."); };

  const initialOptions = {
      "client-id": "AdZsjoZ3Q_Me1qcf2RhlmfnG6oAnShSgDN1TFSh0KvLVRPLsSW5vucJB5a2R1iNd4BDsQEzX8wrGaJhX",
      currency: "USD",
      intent: "capture",
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;
  if (error) return <Container sx={{py: 5}}><Alert severity="error">{error}</Alert></Container>;
  if (!articulo) return null; 
  
  const precioFormateado = formatPrice(articulo.precio);
  const esMiArticulo = isLoggedIn && usuario && usuario.id === articulo.vendedor_id;
  const yaCompradoPorMi = compraInfo && compraInfo.comprado;
  const allImages = articulo.imagenes && articulo.imagenes.length > 0 ? articulo.imagenes.map(img => `${API_URL}${img.url_imagen}`) : [`${API_URL}${articulo.url_portada}`];
  
  return (
    <Container sx={{ py: 4 }}>
      {/* --- SECCIÓN DE LA IMAGEN (CENTRADA) --- */}
      <Paper elevation={3} sx={{ mb: 3, overflow: 'hidden', display: 'flex', justifyContent: 'center', bgcolor: 'background.paper', height: { xs: 300, sm: 450, md: 550 } }}>
          <CardMedia component="img" image={imagenSeleccionada} alt={articulo.titulo} sx={{ width: 'auto', height: '100%', objectFit: 'contain' }} />
      </Paper>
      <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', p: 1, justifyContent: 'center' }}>
          {allImages.map((imgUrl, index) => (
              <Box key={index} onClick={() => setImagenSeleccionada(imgUrl)} sx={{ cursor: 'pointer', border: 2, borderColor: imagenSeleccionada === imgUrl ? 'primary.main' : 'transparent', p: '2px', borderRadius: 1, lineHeight: 0 }}>
                  <Avatar variant="rounded" src={imgUrl} alt={`thumbnail ${index}`} sx={{ width: 80, height: 80 }}/>
              </Box>
          ))}
      </Stack>

      {/* --- SECCIÓN DE DETALLES (UNA SOLA COLUMNA CENTRADA) --- */}
      <Box sx={{ maxWidth: 'md', mx: 'auto', mt: 5 }}>
        <Stack spacing={3} alignItems="center">

          <Typography variant="h4" component="h1" fontWeight="bold" textAlign="center">
            {articulo.titulo}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            <Chip label={articulo.categoria} color="primary" />
            <Chip label={articulo.condicion} variant="outlined" />
          </Stack>
          
          <Typography variant="h2" fontWeight="bold" color="secondary.main">
            {precioFormateado}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Avatar sx={{ width: 48, height: 48, mr: 2 }} src={articulo.vendedor_foto_perfil ? `${API_URL}${articulo.vendedor_foto_perfil}` : undefined} />
              <Box>
                  <Typography variant="body2" color="text.secondary">Vendido por</Typography>
                  <Link component={RouterLink} to={`/perfil/${articulo.vendedor_id}`}>{articulo.vendedor_nombre}</Link>
              </Box>
          </Box>

          <Paper variant="outlined" sx={{ p: 3, width: '100%', maxWidth: 450 }}>
            <Stack spacing={2}>
              {/* --- LÓGICA DE BOTONES --- */}
              {pagoExitoso && <Alert severity="success" icon={<FaCheckCircle />}>¡Pago realizado con éxito!</Alert>}
              
              {yaCompradoPorMi && compraInfo.transaccion.estado === 'Pagado' && !pagoExitoso && (
                  <Box textAlign="center">
                      <Typography variant="h6" color="primary">✅ Compra Realizada</Typography>
                      <Typography>Tu dinero está seguro. <strong>Estado:</strong> {compraInfo.transaccion.estado}</Typography>
                  </Box>
              )}

              {yaCompradoPorMi && compraInfo.transaccion.estado === 'Pendiente' && !pagoExitoso && (
                  <Box textAlign="center">
                      <Typography variant="h6" color="warning.main">⚠️ Compra Pendiente</Typography>
                      <Typography>Parece que iniciaste una compra pero no la completaste.</Typography>
                      <Button 
                          variant="contained" 
                          color="primary" 
                          sx={{ mt: 2 }}
                          onClick={() => setCompraInfo(null)} // Esto volverá a mostrar los botones de PayPal
                      >
                          Completar Compra
                      </Button>
                  </Box>
              )}

              {!esMiArticulo && !yaCompradoPorMi && !pagoExitoso && (
                  isLoggedIn ? (
                      <PayPalScriptProvider options={initialOptions}>
                          <PayPalButtons 
                              style={{ layout: "horizontal" }} 
                              createOrder={async () => {
                                  const token = localStorage.getItem('token');
                                  const response = await axios.post(`${API_URL}/api/pagos/crear-orden`, { articulo_id: articulo.id }, { headers: { 'Authorization': `Bearer ${token}` } });
                                  return response.data.orderID;
                              }}
                              onApprove={async (data) => {
                                  const token = localStorage.getItem('token');
                                  await axios.post(`${API_URL}/api/pagos/capturar-orden`, { orderID: data.orderID }, { headers: { 'Authorization': `Bearer ${token}` } });
                                  setPagoExitoso(true);
                              }}
                          />
                      </PayPalScriptProvider>
                  ) : (
                      <Button variant="contained" color="primary" size="large" fullWidth onClick={() => navigate('/login')}>Inicia Sesión para Comprar</Button>
                  )
              )}

              {isLoggedIn && !esMiArticulo && (
                  <Button variant="outlined" startIcon={<FaComments />} fullWidth onClick={handleContactarVendedor}>Contactar al Vendedor</Button>
              )}

              {esMiArticulo && (
                  <Stack spacing={1}>
                      <Typography variant="h6" textAlign="center">Panel de Vendedor</Typography>
                      <Button variant="contained" startIcon={<FaShippingFast/>} fullWidth onClick={handleGenerarEnvio}>Generar Guía de Envío</Button>
                      <Button component={RouterLink} to={`/articulo/${id}/editar`} variant="outlined" startIcon={<FaEdit />} fullWidth>Editar Artículo</Button>
                      <Button variant="outlined" color="error" startIcon={<FaTrash />} fullWidth onClick={handleEliminarArticulo}>Eliminar Artículo</Button>
                  </Stack>
              )}
            </Stack>
          </Paper>
          
          <Box sx={{ width: '100%', pt: 3 }}>
            <Divider />
            <Typography variant="h5" fontWeight="bold" sx={{ mt: 3 }}>Descripción</Typography>
            <Typography sx={{ lineHeight: 1.7, mt: 1, whiteSpace: 'pre-wrap' }}>
              {articulo.descripcion || 'El vendedor no incluyó una descripción.'}
            </Typography>
          </Box>
          
          <Box sx={{ width: '100%', pt: 3 }}>
             <Divider />
             <Paper elevation={0} sx={{ p: {xs: 1, md: 2}, mt: 3 }}>
                <QASeccion preguntas={articulo.preguntas || []} articuloId={id} vendedorId={articulo.vendedor_id} usuario={usuario} />
            </Paper>
          </Box>

        </Stack>
      </Box>
    </Container>
  );
}

export default ArticuloDetalle;
