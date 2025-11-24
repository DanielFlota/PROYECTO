const jwt = require('jsonwebtoken');

// Volvemos a necesitar la clave secreta
const JWT_SECRET = 'esta-es-mi-llave-secreta-para-collectionplace';

function authMiddleware(req, res, next) {
    // 1. Obtener el token del "header" de la petición
    // El frontend lo enviará así: "Bearer <token>"
    const authHeader = req.header('Authorization');

    // 2. Si no hay header o no empieza con "Bearer ", rechazar
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Acceso denegado. No se proporcionó token.' });
    }

    // 3. Extraer solo el token (quitando "Bearer ")
    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Acceso denegado. Token malformado.' });
    }

    try {
        // 4. Verificar el token usando la clave secreta
        const payloadVerificado = jwt.verify(token, JWT_SECRET);
        
        // 5. ¡Éxito! Adjuntamos el payload (que tiene el id y email)
        // a la petición (req) para que el siguiente endpoint lo pueda usar.
        req.usuario = payloadVerificado.usuario;
        
        // 6. Dejar pasar al usuario al endpoint
        next(); 
    } catch (error) {
        // Si el token es inválido o expiró
        res.status(401).json({ error: 'Token no válido.' });
    }
}

module.exports = authMiddleware; // Exportamos la función