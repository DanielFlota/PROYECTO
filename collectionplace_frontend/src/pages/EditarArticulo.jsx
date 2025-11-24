import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { 
    Container, Paper, Typography, TextField, Button, CircularProgress, 
    Alert, Box, Grid, Select, MenuItem, InputLabel, FormControl, 
    OutlinedInput, InputAdornment, Divider, IconButton, Card, CardMedia, CardActions
} from '@mui/material';
import { FaSave, FaTrash, FaUpload, FaCamera } from 'react-icons/fa';

const API_URL = 'http://localhost:4000';

const categorias = ["Figuras", "Cartas (TCG)", "Comics", "Monedas", "Otro"];
const condiciones = ["Mint (Perfecto)", "Near Mint (Casi perfecto)", "Usado", "Dañado"];

// --- Componente de Carga de Archivos con Estilo ---
const VisuallyHiddenInput = (props) => (
    <input type="file" multiple style={{ display: 'none' }} {...props} />
);

function EditarArticulo() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        titulo: '', descripcion: '', precio: '', categoria: '', condicion: '',
        peso_paquete_kg: '', dimension_paquete_l_cm: '', 
        dimension_paquete_a_cm: '', dimension_paquete_h_cm: ''
    });
    const [imagenes, setImagenes] = useState([]);
    const [nuevasImagenes, setNuevasImagenes] = useState([]);
    
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    const fetchArticulo = useCallback(async () => {
        try {
            const respuesta = await axios.get(`${API_URL}/api/articulos/${id}`);
            const articulo = respuesta.data;
            setFormData({
                titulo: articulo.titulo || '',
                descripcion: articulo.descripcion || '',
                precio: articulo.precio || '',
                categoria: articulo.categoria || 'Otro',
                condicion: articulo.condicion || 'Usado',
                peso_paquete_kg: articulo.peso_paquete_kg || '',
                dimension_paquete_l_cm: articulo.dimension_paquete_l_cm || '',
                dimension_paquete_a_cm: articulo.dimension_paquete_a_cm || '',
                dimension_paquete_h_cm: articulo.dimension_paquete_h_cm || ''
            });
            setImagenes(articulo.imagenes || []);
        } catch (err) {
            console.error("Error al cargar datos para editar:", err);
            setError("No se pudo cargar el artículo. Es posible que no exista o no tengas permiso para editarlo.");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchArticulo();
    }, [fetchArticulo]);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMensaje('');
        setError('');
        setIsSubmitting(true);
        const token = localStorage.getItem('token');
        if (!token) {
            setError("Debes iniciar sesión para editar.");
            setIsSubmitting(false);
            return;
        }
        try {
            await axios.put(`${API_URL}/api/articulos/${id}`, formData, { headers: { 'Authorization': `Bearer ${token}` } });
            setMensaje('¡Datos de texto actualizados con éxito!');
        } catch (error) {
            setError(error.response?.data?.error || "Ocurrió un error al guardar los datos.");
            console.error('Error al actualizar:', error);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleDeleteImage = async (imagenId) => {
        if (window.confirm('¿Estás seguro de que quieres eliminar esta imagen?')) {
            const token = localStorage.getItem('token');
            try {
                await axios.delete(`${API_URL}/api/articulos/imagenes/${imagenId}`, { headers: { 'Authorization': `Bearer ${token}` } });
                setImagenes(imagenes.filter(img => img.id !== imagenId));
                setMensaje('Imagen eliminada.');
            } catch (err) {
                setError(err.response?.data?.error || 'Error al eliminar la imagen.');
            }
        }
    };

    const handleNuevasImagenesChange = (e) => setNuevasImagenes([...e.target.files]);

    const handleUploadNuevasImagenes = async () => {
        if (nuevasImagenes.length === 0) {
            setError("Primero selecciona imágenes para subir.");
            return;
        }
        setIsUploading(true);
        setError('');
        setMensaje('');
        const token = localStorage.getItem('token');
        const data = new FormData();
        for (const file of nuevasImagenes) {
            data.append('nuevas_imagenes', file);
        }

        try {
            await axios.post(`${API_URL}/api/articulos/${id}/imagenes`, data, { headers: { 'Authorization': `Bearer ${token}` } });
            setMensaje('Imágenes subidas con éxito. Actualizando lista...');
            setNuevasImagenes([]);
            await fetchArticulo(); // Recargar la lista de imágenes
        } catch (err) {
            setError(err.response?.data?.error || 'Error al subir imágenes.');
        } finally {
            setIsUploading(false);
        }
    };

    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
             <Typography variant="h4" component="h1" gutterBottom fontWeight="bold">Editar Artículo</Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            {mensaje && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMensaje('')}>{mensaje}</Alert>}

            {/* --- SECCIÓN DE IMÁGENES --- */}
            <Paper elevation={3} sx={{ p: { xs: 2, md: 3 }, mb: 4 }}>
                <Typography variant="h5" gutterBottom>Gestionar Imágenes</Typography>
                <Grid container spacing={2}>
                    {imagenes.map((img) => (
                        <Grid item key={img.id} xs={6} sm={4} md={3}>
                            <Card sx={{ position: 'relative' }}>
                                <CardMedia component="img" height="140" image={`${API_URL}${img.url_imagen}`} alt="Imagen de artículo" />
                                <CardActions sx={{ justifyContent: 'center' }}>
                                    <IconButton size="small" color="error" onClick={() => handleDeleteImage(img.id)} disabled={img.es_portada}>
                                        <FaTrash />
                                    </IconButton>
                                </CardActions>
                                {img.es_portada && <Box sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'primary.main', color: 'white', px: 1, borderRadius: 1, fontSize: '0.75rem' }}>Portada</Box>}
                            </Card>
                        </Grid>
                    ))}
                </Grid>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6" gutterBottom>Añadir Nuevas Imágenes</Typography>
                <Button component="label" variant="outlined" startIcon={<FaCamera />}>
                    Seleccionar Archivos
                    <VisuallyHiddenInput onChange={handleNuevasImagenesChange} />
                </Button>
                {nuevasImagenes.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle1">{nuevasImagenes.length} imágenes seleccionadas:</Typography>
                        <ul>{nuevasImagenes.map(f => <li key={f.name}>{f.name}</li>)}</ul>
                        <Box sx={{ mt: 1, position: 'relative' }}>
                            <Button variant="contained" startIcon={<FaUpload />} onClick={handleUploadNuevasImagenes} disabled={isUploading}>
                                Subir Imágenes
                            </Button>
                            {isUploading && <CircularProgress size={24} sx={{ position: 'absolute', top: '50%', left: '50%', mt: '-12px', ml: '-12px' }} />}
                        </Box>
                    </Box>
                )}
            </Paper>

            {/* --- SECCIÓN DE DATOS DE TEXTO --- */}
            <Paper elevation={3} sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
                 <Typography variant="h5" gutterBottom>Editar Detalles del Artículo</Typography>
                <form onSubmit={handleSubmit}>
                    <Grid container spacing={3}>
                        <Grid item xs={12}><TextField name="titulo" label="Título del Artículo" value={formData.titulo} onChange={handleChange} fullWidth required /></Grid>
                        <Grid item xs={12}><TextField name="descripcion" label="Descripción" value={formData.descripcion} onChange={handleChange} multiline rows={4} fullWidth /></Grid>
                        <Grid item xs={12} sm={4}>
                           <FormControl fullWidth required>
                                <InputLabel htmlFor="precio">Precio</InputLabel>
                                <OutlinedInput id="precio" name="precio" type="number" value={formData.precio} onChange={handleChange} startAdornment={<InputAdornment position="start">USD</InputAdornment>} label="Precio" inputProps={{ min: "0.01", step: "0.01" }} />
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <FormControl fullWidth required>
                                <InputLabel id="categoria-label">Categoría</InputLabel>
                                <Select labelId="categoria-label" name="categoria" value={formData.categoria} onChange={handleChange} label="Categoría">
                                    {categorias.map(cat => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <FormControl fullWidth required>
                                <InputLabel id="condicion-label">Condición</InputLabel>
                                <Select labelId="condicion-label" name="condicion" value={formData.condicion} onChange={handleChange} label="Condición">
                                    {condiciones.map(con => <MenuItem key={con} value={con}>{con}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12}>
                            <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
                                <Typography variant="h6" gutterBottom>Datos de Envío (Opcional)</Typography>
                                <Grid container spacing={2}>
                                    <Grid item xs={12} sm={6} md={3}><TextField type="number" name="peso_paquete_kg" label="Peso (kg)" value={formData.peso_paquete_kg} onChange={handleChange} fullWidth inputProps={{ step: "0.01" }} /></Grid>
                                    <Grid item xs={12} sm={6} md={3}><TextField type="number" name="dimension_paquete_l_cm" label="Largo (cm)" value={formData.dimension_paquete_l_cm} onChange={handleChange} fullWidth inputProps={{ step: "0.1" }} /></Grid>
                                    <Grid item xs={12} sm={6} md={3}><TextField type="number" name="dimension_paquete_a_cm" label="Ancho (cm)" value={formData.dimension_paquete_a_cm} onChange={handleChange} fullWidth inputProps={{ step: "0.1" }} /></Grid>
                                    <Grid item xs={12} sm={6} md={3}><TextField type="number" name="dimension_paquete_h_cm" label="Alto (cm)" value={formData.dimension_paquete_h_cm} onChange={handleChange} fullWidth inputProps={{ step: "0.1" }} /></Grid>
                                </Grid>
                            </Paper>
                        </Grid>
                        <Grid item xs={12}>
                            <Box sx={{ mt: 3, position: 'relative' }}>
                                <Button type="submit" variant="contained" color="primary" size="large" fullWidth disabled={isSubmitting} startIcon={<FaSave />}>
                                    Guardar Cambios de Texto
                                </Button>
                                {isSubmitting && <CircularProgress size={24} sx={{ position: 'absolute', top: '50%', left: '50%', mt: '-12px', ml: '-12px' }} />}
                            </Box>
                        </Grid>
                    </Grid>
                </form>
            </Paper>
        </Container>
    );
}

export default EditarArticulo;