import React, { useState } from 'react';
import axios from 'axios';
import { Link as RouterLink } from 'react-router-dom';
import { Container, Paper, Box, Typography, TextField, Button, Alert, Link } from '@mui/material';

function Login({ onLoginSuccess }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [mensaje, setMensaje] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const respuesta = await axios.post('http://localhost:4000/api/login', { email, password });
            if (respuesta.data.token) {
                localStorage.setItem('token', respuesta.data.token);
                setMensaje('');
                onLoginSuccess();
            }
            setEmail('');
            setPassword('');
        } catch (error) {
            setMensaje(`Error: ${error.response ? error.response.data.error : 'Error de conexión'}`);
            localStorage.removeItem('token'); 
        }
    };

    return (
        <Container component="main" maxWidth="xs" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
            <Paper elevation={6} sx={{ p: 4, width: '100%' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Typography component="h1" variant="h5">
                        Iniciar Sesión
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
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            name="password"
                            label="Contraseña"
                            type="password"
                            id="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            sx={{ mt: 3, mb: 2 }}
                        >
                            Entrar
                        </Button>
                        {mensaje && <Alert severity="error" sx={{ width: '100%', mt: 1 }}>{mensaje}</Alert>}
                        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
                            ¿No tienes cuenta?{' '}
                            <Link component={RouterLink} to="/registro" variant="body2">
                                Regístrate aquí
                            </Link>
                        </Typography>
                    </Box>
                </Box>
            </Paper>
        </Container>
    );
}

export default Login;