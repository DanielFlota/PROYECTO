import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
    Container, Paper, Typography, Grid, TextField, Button, 
    Select, MenuItem, FormControl, InputLabel, Box, Alert, 
    CircularProgress, InputAdornment
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { FaUpload } from 'react-icons/fa';
import { useCurrency } from '../context/CurrencyContext';

const VisuallyHiddenInput = styled('input')({
    clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', height: 1,
    overflow: 'hidden', position: 'absolute', bottom: 0,
    left: 0, whiteSpace: 'nowrap', width: 1,
});

const validarTitulo = (titulo) => {
    if (!titulo) return 'El título no puede estar vacío.';
    const tituloLimpio = titulo.trim();
    if (tituloLimpio.length < 10 || tituloLimpio.length > 80) {
        return 'El título debe tener entre 10 y 80 caracteres.';
    }
    const soloNumeros = /^\d+$/;
    if (soloNumeros.test(tituloLimpio)) {
        return 'El título no puede ser solo números.';
    }
    const caracteresRepetidos = /(.)\1{4,}/;
    if (caracteresRepetidos.test(tituloLimpio)) {
        return 'El título contiene demasiados caracteres repetidos.';
    }
    return '';
};

function PublicarArticulo() {
    const { supportedCurrencies, rates } = useCurrency();
    const [formData, setFormData] = useState({
        titulo: '', descripcion: '', precio: '', categoria: 'Figuras', 
        condicion: 'Mint', peso_paquete_kg: '', dimension_paquete_l_cm: '',
        dimension_paquete_a_cm: '', dimension_paquete_h_cm: ''
    });
    
    const [imagenes, setImagenes] = useState(null);
    const [publicationCurrency, setPublicationCurrency] = useState('USD');
    const [mensaje, setMensaje] = useState({ text: '', type: 'info' });
    const [loading, setLoading] = useState(false);
    const [tituloError, setTituloError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (name === 'titulo') {
            setTituloError(validarTitulo(value));
        }
    };

    const handleFileChange = (e) => setImagenes(e.target.files);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMensaje({ text: '' });
        const errorTitulo = validarTitulo(formData.titulo);
        if (errorTitulo) {
            setTituloError(errorTitulo);
            return;
        }
        if (!formData.precio || parseFloat(formData.precio) <= 0) {
             setMensaje({ text: 'Error: El precio debe ser un número positivo.', type: 'error' });
             return;
        }

        setLoading(true);

        if (!imagenes || imagenes.length < 3) {
            setMensaje({ text: 'Error: Debes subir un mínimo de 3 imágenes.', type: 'error' });
            setLoading(false);
            return;
        }
        if (imagenes.length > 8) {
            setMensaje({ text: 'Error: Puedes subir un máximo de 8 imágenes.', type: 'error' });
            setLoading(false);
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            setMensaje({ text: 'Error: Debes iniciar sesión para publicar.', type: 'error' });
            setLoading(false);
            return;
        }
        
        // --- CONVERSIÓN DE MONEDA ---
        const rate = rates[publicationCurrency] || 1;
        const precioEnUSD = parseFloat(formData.precio) / rate;

        const dataParaEnviar = new FormData();
        // Append all text data, but use the converted price
        Object.keys(formData).forEach(key => {
            if(key === 'precio') {
                dataParaEnviar.append('precio', precioEnUSD.toFixed(2));
            } else {
                dataParaEnviar.append(key, formData[key]);
            }
        });
        for (let i = 0; i < imagenes.length; i++) {
            dataParaEnviar.append('imagenes', imagenes[i]);
        }

        try {
            const respuesta = await axios.post('http://localhost:4000/api/articulos', dataParaEnviar, { headers: { 'Authorization': `Bearer ${token}` } });
            setMensaje({ text: respuesta.data.message + " Redirigiendo...", type: 'success' });
            setTimeout(() => navigate(`/`), 2000);
            
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message;
            setMensaje({ text: `Error: ${errorMsg}`, type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container maxWidth="md">
            <Paper elevation={3} sx={{ p: { xs: 2, md: 4 }, mt: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom align="center">Publicar un Artículo</Typography>
                <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 4 }}>
                    Completa los detalles para poner tu artículo a la venta.
                </Typography>

                <form onSubmit={handleSubmit}>
                    <Grid container spacing={3}>
                        <Grid item xs={12}>
                            <Button component="label" role={undefined} variant="contained" tabIndex={-1} startIcon={<FaUpload />} fullWidth>
                                Subir Imágenes (Mín. 3, Máx. 8)
                                <VisuallyHiddenInput type="file" name="imagenes" onChange={handleFileChange} multiple accept="image/png, image/jpeg" required />
                            </Button>
                            {imagenes && <Typography sx={{ mt: 1, textAlign: 'center' }}>{imagenes.length} archivo(s) seleccionado(s)</Typography>}
                        </Grid>

                        <Grid item xs={12}>
                            <TextField label="Título del Artículo" name="titulo" value={formData.titulo} onChange={handleChange} required fullWidth error={!!tituloError} helperText={tituloError} />
                        </Grid>

                        <Grid item xs={12}>
                            <TextField label="Descripción" name="descripcion" value={formData.descripcion} onChange={handleChange} multiline rows={4} fullWidth />
                        </Grid>

                        <Grid item xs={12} sm={7}>
                            <TextField 
                                label="Precio" 
                                name="precio" 
                                type="number" 
                                value={formData.precio} 
                                onChange={handleChange} 
                                required 
                                fullWidth 
                                InputProps={{ 
                                    min: "0.01", 
                                    step: "0.01",
                                    startAdornment: <InputAdornment position="start">{supportedCurrencies[publicationCurrency]?.symbol || '$'}</InputAdornment>
                                }} 
                            />
                        </Grid>
                        <Grid item xs={12} sm={5}>
                             <FormControl fullWidth required>
                                <InputLabel>Moneda</InputLabel>
                                <Select
                                    name="publicationCurrency"
                                    value={publicationCurrency}
                                    label="Moneda"
                                    onChange={(e) => setPublicationCurrency(e.target.value)}
                                >
                                    {Object.keys(supportedCurrencies).map(code => (
                                        <MenuItem key={code} value={code}>{code} - {supportedCurrencies[code].name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth required>
                                <InputLabel>Categoría</InputLabel>
                                <Select name="categoria" value={formData.categoria} label="Categoría" onChange={handleChange}>
                                    <MenuItem value="Figuras">Figuras</MenuItem>
                                    <MenuItem value="Cartas">Cartas (TCG)</MenuItem>
                                    <MenuItem value="Comics">Cómics</MenuItem>
                                    <MenuItem value="Monedas">Monedas</MenuItem>
                                    <MenuItem value="Otro">Otro</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth required>
                                <InputLabel>Condición</InputLabel>
                                <Select name="condicion" value={formData.condicion} label="Condición" onChange={handleChange}>
                                    <MenuItem value="Mint">Mint (Perfecto)</MenuItem>
                                    <MenuItem value="Near Mint">Near Mint (Casi perfecto)</MenuItem>
                                    <MenuItem value="Usado">Usado</MenuItem>
                                    <MenuItem value="Dañado">Dañado</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12}>
                            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2, mt: 2 }}>
                                <Typography variant="h6" gutterBottom>Datos de Envío (Opcional)</Typography>
                                <Grid container spacing={2}>
                                    <Grid item xs={12} sm={4}><TextField label="Peso (kg)" name="peso_paquete_kg" type="number" value={formData.peso_paquete_kg} onChange={handleChange} fullWidth inputProps={{ step: "0.01" }} /></Grid>
                                    <Grid item xs={12} sm={8}>
                                        <Grid container spacing={1}>
                                            <Grid item xs={4}><TextField label="Largo (cm)" name="dimension_paquete_l_cm" type="number" value={formData.dimension_paquete_l_cm} onChange={handleChange} fullWidth /></Grid>
                                            <Grid item xs={4}><TextField label="Ancho (cm)" name="dimension_paquete_a_cm" type="number" value={formData.dimension_paquete_a_cm} onChange={handleChange} fullWidth /></Grid>
                                            <Grid item xs={4}><TextField label="Alto (cm)" name="dimension_paquete_h_cm" type="number" value={formData.dimension_paquete_h_cm} onChange={handleChange} fullWidth /></Grid>
                                        </Grid>
                                    </Grid>
                                </Grid>
                            </Box>
                        </Grid>

                        <Grid item xs={12}>
                            <Button type="submit" variant="contained" color="primary" size="large" fullWidth disabled={loading}>
                                {loading ? <CircularProgress size={24} /> : 'Enviar a Revisión'}
                            </Button>
                        </Grid>
                    </Grid>
                </form>

                {mensaje.text && (
                    <Alert severity={mensaje.type} sx={{ mt: 3, width: '100%' }}>
                        {mensaje.text}
                    </Alert>
                )}
            </Paper>
        </Container>
    );
}

export default PublicarArticulo;