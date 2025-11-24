import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { 
    Container, 
    Paper, 
    Box, 
    Typography, 
    TextField, 
    IconButton, 
    CircularProgress, 
    Alert 
} from '@mui/material';
import { FaPaperPlane } from 'react-icons/fa';

const API_URL = 'http://localhost:4000';

function ConversacionPage({ usuario }) {
  const { id: conversacionId } = useParams();
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const mensajesEndRef = useRef(null);

  const scrollToBottom = () => {
    mensajesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMensajes = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const respuesta = await axios.get(`${API_URL}/api/conversaciones/${conversacionId}/mensajes`, { headers: { 'Authorization': `Bearer ${token}` } });
      setMensajes(respuesta.data);
      setError(null);
    } catch (err) {
      setError('No se pudieron cargar los mensajes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMensajes(); }, [conversacionId]);
  useEffect(() => { scrollToBottom(); }, [mensajes]);

  const handleEnviarMensaje = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim()) return; 
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      await axios.post(`${API_URL}/api/conversaciones/${conversacionId}/mensajes`, { texto_mensaje: nuevoMensaje }, { headers: { 'Authorization': `Bearer ${token}` } });
      setNuevoMensaje(''); 
      fetchMensajes();
    } catch (error) {
      alert(`Error: ${error.response.data.error}`);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper elevation={4} sx={{ height: '80vh', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h5" component="h1">Conversación</Typography>
        </Box>
        
        <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>}
          {error && <Alert severity="error">{error}</Alert>}
          
          {!loading && mensajes.map(msg => (
            <Paper 
              key={msg.id} 
              sx={{
                p: 1.5,
                alignSelf: usuario.id === msg.remitente_id ? 'flex-end' : 'flex-start',
                bgcolor: usuario.id === msg.remitente_id ? 'primary.main' : 'background.paper',
                color: usuario.id === msg.remitente_id ? 'primary.contrastText' : 'text.primary',
                maxWidth: '70%',
                borderRadius: '20px',
              }}
              variant="elevation"
              elevation={2}
            >
              <Typography variant="caption" display="block" sx={{ opacity: 0.8 }}>
                {usuario.id === msg.remitente_id ? 'Tú' : msg.remitente_nombre}
              </Typography>
              <Typography>{msg.texto_mensaje}</Typography>
            </Paper>
          ))}
          <div ref={mensajesEndRef} />
        </Box>

        <Box component="form" onSubmit={handleEnviarMensaje} sx={{ p: 2, borderTop: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            value={nuevoMensaje}
            onChange={(e) => setNuevoMensaje(e.target.value)}
            placeholder="Escribe tu mensaje..."
            variant="outlined"
          />
          <IconButton type="submit" color="primary" disabled={!nuevoMensaje.trim()}>
            <FaPaperPlane />
          </IconButton>
        </Box>
      </Paper>
    </Container>
  );
}

export default ConversacionPage;