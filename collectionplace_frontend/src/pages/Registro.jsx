import React, { useState } from 'react';
import axios from 'axios';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Container, Paper, Box, Typography, TextField, Button, Alert, Link } from '@mui/material';

function Registro() {
    const [email, setEmail] = useState('');
    const [nombre_usuario, setNombreUsuario] = useState('');
    const [password, setPassword] = useState('');
    const [mensaje, setMensaje] = useState({ text: '', type: 'info' });
    
    const navigate = useNavigate(); 

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const datosUsuario = { email, nombre_usuario, password };

        try {
            await axios.post('http://localhost:4000/api/register', datosUsuario);

            setMensaje({ text: '¡Registro exitoso! Redirigiendo...', type: 'success' });
            setEmail('');
            setNombreUsuario('');
            setPassword('');

            setTimeout(() => {
                navigate('/login');
            }, 2000); 

        } catch (error) {
            const errorMsg = error.response?.data?.error || 'Error desconocido';
            setMensaje({ text: `Error: ${errorMsg}`, type: 'error' });
        }
    };

    return (
        <Container component="main" maxWidth="xs" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
            <Paper elevation={6} sx={{ p: 4, width: '100%' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Typography component="h1" variant="h5">
                        Crear Cuenta
                    </Typography>
                    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3, width: '100%' }}>
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            id="email"
                            label="Correo Electrónico"
                            name="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            id="nombre_usuario"
                            label="Nombre de Usuario"
                            name="nombre_usuario"
                            autoComplete="username"
                            value={nombre_usuario}
                            onChange={(e) => setNombreUsuario(e.target.value)}
                        />
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            name="password"
                            label="Contraseña"
                            type="password"
                            id="password"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            sx={{ mt: 3, mb: 2 }}
                        >
                            Registrar
                        </Button>
                        {mensaje.text && <Alert severity={mensaje.type} sx={{ width: '100%', mt: 1 }}>{mensaje.text}</Alert>}
                        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
                            ¿Ya tienes cuenta?{' '}
                            <Link component={RouterLink} to="/login" variant="body2">
                                Inicia sesión
                            </Link>
                        </Typography>
                    </Box>
                </Box>
            </Paper>
        </Container>
    );
}

export default Registro;