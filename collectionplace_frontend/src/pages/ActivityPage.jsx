import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_URL = 'http://localhost:4000';

function ActivityPage({ usuario }) {
  const [transacciones, setTransacciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('compras'); // 'compras' o 'ventas'

  useEffect(() => {
    const fetchHistorial = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const res = await axios.get(`${API_URL}/api/transacciones/historial`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setTransacciones(res.data);
      } catch (error) {
        console.error("Error cargando historial:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistorial();
  }, []);

  // Filtramos las transacciones en el cliente
  const misCompras = transacciones.filter(t => t.comprador_id === usuario.id);
  const misVentas = transacciones.filter(t => t.vendedor_id === usuario.id);

  // Función para asignar color al estado
  const getStatusClass = (status) => {
    const s = status.toLowerCase();
    if (s.includes('pendiente')) return 'status-pendiente';
    if (s.includes('pagado')) return 'status-pagado';
    if (s.includes('enviado') || s.includes('entregado')) return 'status-enviado';
    if (s.includes('disputa')) return 'status-disputa';
    return '';
  };

  // Componente auxiliar para renderizar la lista
  const ListaTransacciones = ({ lista, tipo }) => {
    if (lista.length === 0) {
      return <p style={{textAlign: 'center', color: '#666', marginTop: '40px'}}>No tienes {tipo} registradas aún.</p>;
    }
    return (
      <div>
        {lista.map(t => (
          <Link to={`/articulo/${t.articulo_id}`} key={t.id} className="activity-card">
            <img 
                src={t.url_portada ? `${API_URL}${t.url_portada}` : 'https://via.placeholder.com/80'} 
                alt={t.titulo} 
                className="activity-img"
            />
            <div className="activity-info">
                <h4 style={{margin: '0 0 5px 0'}}>{t.titulo}</h4>
                <p style={{margin: 0, fontSize: '0.9rem', color: '#666'}}>
                    {tipo === 'compras' ? `Vendedor: ${t.vendedor_nombre}` : `Comprador: ${t.comprador_nombre}`}
                </p>
                <p style={{margin: '5px 0', fontWeight: 'bold'}}>${t.monto_total_pagado}</p>
                
                {t.numero_rastreo && (
                    <p style={{margin: 0, fontSize: '0.8rem', color: '#0d6efd'}}>
                        📦 Rastreo: {t.numero_rastreo}
                    </p>
                )}
            </div>
            <div className={`activity-status ${getStatusClass(t.estado)}`}>
                {t.estado}
            </div>
          </Link>
        ))}
      </div>
    );
  };

  if (loading) return <div style={{textAlign: 'center', padding: '50px'}}>Cargando actividad...</div>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h2>Mi Actividad</h2>

      {/* Pestañas */}
      <div className="tabs-container">
        <button 
            className={`tab-button ${activeTab === 'compras' ? 'active' : ''}`}
            onClick={() => setActiveTab('compras')}
        >
            Mis Compras ({misCompras.length})
        </button>
        <button 
            className={`tab-button ${activeTab === 'ventas' ? 'active' : ''}`}
            onClick={() => setActiveTab('ventas')}
        >
            Mis Ventas ({misVentas.length})
        </button>
      </div>

      {/* Contenido */}
      {activeTab === 'compras' ? (
          <ListaTransacciones lista={misCompras} tipo="compras" />
      ) : (
          <ListaTransacciones lista={misVentas} tipo="ventas" />
      )}

    </div>
  );
}

export default ActivityPage;