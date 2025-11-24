import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const API_URL = 'https://api.frankfurter.app';

// 1. Define supported currencies
export const supportedCurrencies = {
    'USD': { symbol: '$', name: 'US Dollar' },
    'EUR': { symbol: '€', name: 'Euro' },
    'JPY': { symbol: '¥', name: 'Japanese Yen' },
    'GBP': { symbol: '£', name: 'British Pound' },
    'MXN': { symbol: '$', name: 'Mexican Peso' },
};

// 2. Create the context
const CurrencyContext = createContext();

// 3. Create a custom hook for easy consumption
export const useCurrency = () => {
    return useContext(CurrencyContext);
};

// 4. Create the provider component
export const CurrencyProvider = ({ children }) => {
    const [currency, setCurrency] = useState('USD');
    const [rates, setRates] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRates = async () => {
            try {
                setLoading(true);
                // Fetch rates with USD as the base currency
                const response = await axios.get(`${API_URL}/latest?from=USD`);
                // Add USD to the rates object for completeness
                response.data.rates['USD'] = 1;
                setRates(response.data.rates);
            } catch (error) {
                console.error("Failed to fetch exchange rates:", error);
                // In case of error, provide a default rates object
                setRates({ 'USD': 1 }); 
            } finally {
                setLoading(false);
            }
        };

        fetchRates();
    }, []);

    const handleSetCurrency = (newCurrency) => {
        if (supportedCurrencies[newCurrency]) {
            setCurrency(newCurrency);
        }
    };
    
    // Function to format prices
    const formatPrice = (amountInUsd) => {
        if (loading || !rates[currency]) {
            return '...'; // Or a loading spinner
        }
        
        const rate = rates[currency];
        const convertedAmount = amountInUsd * rate;
        
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency: currency,
        }).format(convertedAmount);
    };

    const value = {
        currency,
        setCurrency: handleSetCurrency,
        rates,
        loading,
        formatPrice,
        supportedCurrencies
    };

    return (
        <CurrencyContext.Provider value={value}>
            {children}
        </CurrencyContext.Provider>
    );
};
