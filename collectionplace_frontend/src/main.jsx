import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
// 1. Importamos el BrowserRouter
import { BrowserRouter } from 'react-router-dom';

// MUI Imports
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import { CurrencyProvider } from './context/CurrencyContext';

// Define a professional Material-UI theme
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#2c3e50', // Dark Slate Blue
    },
    secondary: {
      main: '#1abc9c', // Turquoise/Teal
    },
    background: {
      default: '#f4f6f8', // Light Grey
      paper: '#ffffff',   // White
    },
    text: {
      primary: '#34495e', // Darker Slate
      secondary: '#7f8c8d',// Grey
    },
  },
  typography: {
    fontFamily: 'Roboto, Arial, sans-serif',
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 600 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 500 },
    h6: { fontWeight: 500 },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <CurrencyProvider>
          <App />
        </CurrencyProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);