import React from 'react';
import { useCurrency, supportedCurrencies } from '../context/CurrencyContext';
import { FormControl, Select, MenuItem, Box } from '@mui/material';

function CurrencySelector() {
    const { currency, setCurrency, loading } = useCurrency();

    const handleChange = (event) => {
        setCurrency(event.target.value);
    };

    if (loading) {
        return null; // Don't render selector until rates are loaded
    }

    return (
        <Box sx={{ minWidth: 120, ml: 2 }}>
            <FormControl size="small" fullWidth>
                <Select
                    value={currency}
                    onChange={handleChange}
                    sx={{
                        color: 'inherit',
                        '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: 'rgba(255, 255, 255, 0.5)',
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: 'white',
                        },
                        '& .MuiSvgIcon-root': {
                            color: 'inherit',
                        },
                    }}
                >
                    {Object.keys(supportedCurrencies).map((code) => (
                        <MenuItem key={code} value={code}>
                            {code} ({supportedCurrencies[code].symbol})
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>
        </Box>
    );
}

export default CurrencySelector;
