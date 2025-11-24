import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
    Container, 
    Typography, 
    List, 
    ListItem, 
    ListItemButton, 
    ListItemAvatar, 
    Avatar, 
    ListItemText, 
    Divider, 
    Paper, 
    Box, 
    CircularProgress, 
    Alert 
} from '@mui/material';

const API_URL = 'http://localhost:4000';

function InboxPage() {
  const [conversaciones, setConversaciones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversaciones = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }
      
      try {
        const respuesta = await axios.get(`${API_URL}/api/conversaciones`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setConversaciones(respuesta.data);
      } catch (error) {
        console.error("Error al cargar conversaciones:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchConversaciones();
  }, []);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Mi Bandeja de Entrada
      </Typography>
      
      <Paper elevation={3}>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
            <CircularProgress />
          </Box>
        )}
        
        {!loading && conversaciones.length === 0 && (
          <Alert severity="info" sx={{ m: 2 }}>No tienes mensajes.</Alert>
        )}
        
        {!loading && conversaciones.length > 0 && (
          <List sx={{ bgcolor: 'background.paper' }}>
            {conversaciones.map((chat, index) => (
              <React.Fragment key={chat.id}>
                <ListItem alignItems="flex-start" disablePadding>
                  <ListItemButton component={Link} to={`/conversacion/${chat.id}`}>
                    <ListItemAvatar>
                      <Avatar 
                        variant="rounded"
                        sx={{ width: 60, height: 60, mr: 2 }}
                        src={chat.articulo_portada ? `${API_URL}${chat.articulo_portada}` : undefined} 
                        alt={chat.articulo_titulo}
                      />
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Typography variant="h6" component="div">
                          {chat.articulo_titulo}
                        </Typography>
                      }
                      secondary={
                        `Chat con: ${chat.vendedor_nombre} (Vendedor) y ${chat.comprador_nombre} (Comprador)`
                      }
                    />
                  </ListItemButton>
                </ListItem>
                {index < conversaciones.length - 1 && <Divider variant="inset" component="li" />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>
    </Container>
  );
}

export default InboxPage;