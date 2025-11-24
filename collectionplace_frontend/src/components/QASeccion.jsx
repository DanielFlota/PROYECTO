import React, { useState } from 'react';
import axios from 'axios';
import { 
    Box, 
    Typography, 
    TextField, 
    Button, 
    Alert, 
    List, 
    ListItem, 
    ListItemText, 
    Divider, 
    Paper,
    Stack
} from '@mui/material';

// --- Frontend-side validation for questions ---
const validarPregunta = (texto) => {
    if (!texto) return "La pregunta no puede estar vacía.";
    const textoLimpio = texto.trim();
    if (textoLimpio.length < 10 || textoLimpio.length > 500) {
        return "La pregunta debe tener entre 10 y 500 caracteres.";
    }
    const keywords = ['paypal', 'transferencia', 'whatsapp', 'telegram', 'fuera de', 'zelle', 'bizum', '@', '.com'];
    if (keywords.some(kw => textoLimpio.toLowerCase().includes(kw))) {
        return "No se permite compartir información de contacto o métodos de pago.";
    }
    return ""; // No error
};


function QASeccion({ preguntas, articuloId, vendedorId, usuario }) {
  
  const [textoPregunta, setTextoPregunta] = useState('');
  const [preguntaError, setPreguntaError] = useState(''); // State for question validation error
  const [textoRespuesta, setTextoRespuesta] = useState('');
  const [preguntaAResponder, setPreguntaAResponder] = useState(null);
  const [mensaje, setMensaje] = useState({ text: '', type: 'info' });

  // Handle changes in the question input
  const handlePreguntaChange = (e) => {
      const nuevoTexto = e.target.value;
      setTextoPregunta(nuevoTexto);
      setPreguntaError(validarPregunta(nuevoTexto));
  };

  const enviarPregunta = async (e) => {
    e.preventDefault();
    const errorValidacion = validarPregunta(textoPregunta);
    if (errorValidacion) {
        setPreguntaError(errorValidacion);
        return;
    }

    setMensaje({ text: '' });
    const token = localStorage.getItem('token');
    if (!token) {
        setMensaje({ text: 'Debes iniciar sesión para preguntar', type: 'error' });
        return;
    }

    try {
        await axios.post(
            `http://localhost:4000/api/articulos/${articuloId}/preguntas`,
            { texto_pregunta: textoPregunta },
            { headers: { 'Authorization': `Bearer ${token}` } }
        );
        setMensaje({ text: 'Pregunta enviada. La página se recargará para mostrarla.', type: 'success' });
        setTextoPregunta('');
        setTimeout(() => window.location.reload(), 2000);
    } catch (error) {
        const errorMsg = error.response?.data?.error || 'Error al enviar la pregunta.';
        setMensaje({ text: errorMsg, type: 'error' });
        console.error('Error al preguntar:', error.response?.data);
    }
  };

  const enviarRespuesta = async (e) => {
    e.preventDefault();
    setMensaje({ text: '' });

    if (!textoRespuesta.trim() || !preguntaAResponder) {
        setMensaje({ text: 'Por favor, escribe tu respuesta.', type: 'error' });
        return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
        setMensaje({ text: 'Debes iniciar sesión para responder', type: 'error' });
        return;
    }

    try {
        await axios.post(
            `http://localhost:4000/api/preguntas/${preguntaAResponder}/respuesta`,
            { texto_respuesta: textoRespuesta },
            { headers: { 'Authorization': `Bearer ${token}` } }
        );
        setMensaje({ text: 'Respuesta enviada. La página se recargará para mostrarla.', type: 'success' });
        setTextoRespuesta('');
        setPreguntaAResponder(null);
        setTimeout(() => window.location.reload(), 2000);
    } catch (error) {
        setMensaje({ text: 'Error al enviar la respuesta. ¿Eres el vendedor?', type: 'error' });
        console.error('Error al responder:', error.response.data);
    }
  };


  return (
    <Box>
      <Typography variant="h5" component="h3" gutterBottom>Preguntas y Respuestas</Typography>
      <Divider sx={{ mb: 2 }} />

      {usuario && (
        <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
            <Box component="form" onSubmit={enviarPregunta}>
                <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Haz una pregunta pública"
                    placeholder="Ej: ¿Viene en su caja original? (Mín. 10 caracteres)"
                    value={textoPregunta}
                    onChange={handlePreguntaChange}
                    required
                    sx={{ mb: 2 }}
                    error={!!preguntaError}
                    helperText={preguntaError}
                />
                <Button type="submit" variant="contained" disabled={!textoPregunta || !!preguntaError}>
                    Enviar Pregunta
                </Button>
            </Box>
        </Paper>
      )}

      {mensaje.text && <Alert severity={mensaje.type} sx={{ mb: 2 }}>{mensaje.text}</Alert>}

      <List>
        {preguntas.length === 0 ? (
          <Typography variant="body2" color="text.secondary">Todavía no hay preguntas para este artículo.</Typography>
        ) : (
          preguntas.map((qa) => (
            <React.Fragment key={qa.id}>
              <ListItem alignItems="flex-start" sx={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <ListItemText
                  primary={<Typography variant="subtitle1" fontWeight="bold">Pregunta de {qa.preguntador_nombre}:</Typography>}
                  secondary={<Typography sx={{ whiteSpace: 'pre-wrap' }}>{qa.texto_pregunta}</Typography>}
                />

                {qa.texto_respuesta ? (
                  <Paper variant="outlined" sx={{ ml: 4, mt: 1, p: 1.5, width: 'calc(100% - 32px)' }}>
                    <Typography variant="subtitle2" fontWeight="bold">Respuesta del vendedor:</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{qa.texto_respuesta}</Typography>
                  </Paper>
                ) : (
                  usuario && usuario.id === vendedorId && (
                    <Button 
                      variant="outlined"
                      size="small"
                      sx={{ ml: 4, mt: 1 }}
                      onClick={() => {
                          setPreguntaAResponder(qa.id);
                          setTextoRespuesta('');
                      }}
                    >
                      Responder
                    </Button>
                  )
                )}

                {preguntaAResponder === qa.id && (
                   <Paper elevation={1} sx={{ ml: 4, mt: 2, p: 2, width: 'calc(100% - 32px)' }}>
                      <Box component="form" onSubmit={enviarRespuesta}>
                        <TextField
                          fullWidth
                          multiline
                          rows={3}
                          label="Tu respuesta"
                          value={textoRespuesta}
                          onChange={(e) => setTextoRespuesta(e.target.value)}
                          required
                          sx={{ mb: 2 }}
                        />
                        <Stack direction="row" spacing={1}>
                            <Button type="submit" variant="contained">
                                Enviar Respuesta
                            </Button>
                            <Button 
                              type="button" 
                              variant="outlined"
                              onClick={() => setPreguntaAResponder(null)}
                            >
                              Cancelar
                            </Button>
                        </Stack>
                      </Box>
                    </Paper>
                )}
              </ListItem>
              {preguntas.indexOf(qa) < preguntas.length - 1 && <Divider component="li" />}
            </React.Fragment>
          ))
        )}
      </List>
    </Box>
  );
}

export default QASeccion;