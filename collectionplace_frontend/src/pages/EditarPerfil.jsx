import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
    Container, 
    Paper, 
    Typography, 
    TextField, 
    Button, 
    Box, 
    Avatar, 
    Stack, 
    Alert, 
    CircularProgress 
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { FaUpload } from 'react-icons/fa';

const API_URL = 'http://localhost:4000';

const VisuallyHiddenInput = styled('input')({
    clip: 'rect(0 0 0 0)',
    clipPath: 'inset(50%)',
    height: 1,
    overflow: 'hidden',
    position: 'absolute',
    bottom: 0,
    left: 0,
    whiteSpace: 'nowrap',
    width: 1,
});

function EditarPerfil({ usuario }) {
    const navigate = useNavigate();
    
    const [biografia, setBiografia] = useState('');
    const [fotoPerfil, setFotoPerfil] = useState(null);
    const [banner, setBanner] = useState(null);

    const [previewFoto, setPreviewFoto] = useState(null);
    const [previewBanner, setPreviewBanner] = useState(null);

    const [mensaje, setMensaje] = useState({ text: '', type: 'info' });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (usuario) {
            const fetchDatos = async () => {
                try {
                   const res = await axios.get(`${API_URL}/api/usuarios/${usuario.id}/perfil`);
                   setBiografia(res.data.biografia || '');
                   if(res.data.url_foto_perfil) setPreviewFoto(`${API_URL}${res.data.url_foto_perfil}`);
                   if(res.data.url_banner) setPreviewBanner(res.data.url_banner.startsWith('http') ? res.data.url_banner : `${API_URL}${res.data.url_banner}`);
                } catch (err) { console.error(err); }
            };
            fetchDatos();
        }
    }, [usuario]);

    const handleFotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFotoPerfil(file);
            setPreviewFoto(URL.createObjectURL(file));
        }
    };

    const handleBannerChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setBanner(file);
            setPreviewBanner(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMensaje({text: ''});

        const token = localStorage.getItem('token');
        if (!token) return;

        const data = new FormData();
        data.append('biografia', biografia);
        if (fotoPerfil) data.append('foto_perfil', fotoPerfil);
        if (banner) data.append('banner', banner);

        try {
            await axios.put(`${API_URL}/api/usuarios/perfil`, data, { headers: { 'Authorization': `Bearer ${token}` } });
            setMensaje({text: '¡Perfil actualizado con éxito! Redirigiendo...', type: 'success'});
            setTimeout(() => {
                navigate(`/perfil/${usuario.id}`);
                window.location.reload();
            }, 1500);

        } catch (error) {
            setMensaje({text: 'Error al actualizar el perfil.', type: 'error'});
        } finally {
            setLoading(false);
        }
    };

    if (!usuario) return <CircularProgress />;

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Paper elevation={4} sx={{ p: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom>
                    Editar mi Perfil
                </Typography>
                
                <Box component="form" onSubmit={handleSubmit}>
                    <Stack spacing={4}>
                        {/* --- CAMPO: FOTO DE PERFIL --- */}
                        <Stack spacing={2} alignItems="center">
                            <Typography component="label" variant="h6">Foto de Perfil</Typography>
                            <Avatar src={previewFoto} sx={{ width: 120, height: 120, mb: 1, border: '2px solid', borderColor: 'divider' }}/>
                            <Button
                                component="label"
                                role={undefined}
                                variant="outlined"
                                tabIndex={-1}
                                startIcon={<FaUpload />}
                            >
                                Cambiar Foto
                                <VisuallyHiddenInput type="file" accept="image/*" onChange={handleFotoChange} />
                            </Button>
                        </Stack>

                        {/* --- CAMPO: BANNER --- */}
                        <Stack spacing={2} alignItems="center">
                            <Typography component="label" variant="h6">Banner de la Tienda</Typography>
                            <Box sx={{
                                width: '100%', height: '150px', 
                                background: 'background.default', borderRadius: 2,
                                backgroundImage: previewBanner ? `url(${previewBanner})` : 'none',
                                backgroundSize: 'cover', backgroundPosition: 'center', border: '1px dashed', borderColor: 'divider'
                            }}/>
                            <Button
                                component="label"
                                role={undefined}
                                variant="outlined"
                                tabIndex={-1}
                                startIcon={<FaUpload />}
                            >
                                Cambiar Banner
                                <VisuallyHiddenInput type="file" accept="image/*" onChange={handleBannerChange} />
                            </Button>
                        </Stack>
                        
                        {/* --- CAMPO: BIOGRAFÍA --- */}
                        <TextField
                            label="Biografía / Sobre mí"
                            value={biografia} 
                            onChange={(e) => setBiografia(e.target.value)}
                            placeholder="Cuéntanos sobre tu colección o tus reglas de venta..."
                            multiline
                            rows={5}
                            fullWidth
                            inputProps={{ maxLength: 500 }}
                            helperText={`${biografia.length}/500 caracteres`}
                        />

                        <Button type="submit" variant="contained" size="large" disabled={loading}>
                            {loading ? <CircularProgress size={24} /> : 'Guardar Cambios'}
                        </Button>

                    </Stack>
                </Box>
                
                {mensaje.text && <Alert severity={mensaje.type} sx={{mt: 3}}>{mensaje.text}</Alert>}
            </Paper>
        </Container>
    );
}

export default EditarPerfil;