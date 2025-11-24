// --- 1. Importar las dependencias ---
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const authMiddleware = require('./authMiddleware');
const multer = require('multer'); 
const path = require('path');     
const paypal = require('@paypal/checkout-server-sdk'); 
const fs = require('fs-extra'); 

// --- 2. Configuración Inicial ---
const app = express();
const PORT = 4000; 

// --- 3. Middlewares ---
app.use(cors()); 
app.use(express.json()); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- 4. Configuración de la Conexión a la BD (XAMPP) ---
const dbConfig = {
    host: 'localhost',
    user: 'root', 
    password: '', 
    database: 'collectionplace_db' 
};

// --- Clave secreta para firmar los Tokens ---
const JWT_SECRET = 'esta-es-mi-llave-secreta-para-collectionplace';

// --- Configuración de PayPal ---
const PAYPAL_CLIENT_ID = 'AdZsjoZ3Q_Me1qcf2RhlmfnG6oAnShSgDN1TFSh0KvLVRPLsSW5vucJB5a2R1iNd4BDsQEzX8wrGaJhX'; 
const PAYPAL_CLIENT_SECRET = 'EF7EymLV3dsWmdA79aLAOtflHX5QB4mtp4GYAue7ErcJbIwe1Cqw0mWjkL7tWrRTEE72iV2AqNLs1hAz'; 

const environment = new paypal.core.SandboxEnvironment(PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET);
const paypalClient = new paypal.core.PayPalHttpClient(environment);

// --- Configuración de Multer ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); 
    },
    filename: function (req, file, cb) {
        const unico = `articulo-${Date.now()}-${Math.round(Math.random() * 1E9)}`;
        cb(null, unico + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// --- Validadores ---
function validarMensajeSeguro(texto) {
    if (!texto) return false;
    const textoLower = texto.toLowerCase();
    const emailRegex = /\S+@\S+\.\S+/;
    if (emailRegex.test(textoLower)) return false; 
    const phoneRegex = /\d{7,}/;
    if (phoneRegex.test(textoLower.replace(/\s+/g, ''))) return false;
    const keywords = ['paypal', 'transferencia', 'whatsapp', 'telegram', 'fuera de', 'zelle', 'bizum'];
    if (keywords.some(kw => textoLower.includes(kw))) return false;
    return true; 
}
function validarTextoCoherente(texto) {
    if (!texto) return { valido: false, motivo: 'El texto no puede estar vacío.' };
    const textoLimpio = texto.trim();
    if (textoLimpio.length < 5 || textoLimpio.length > 500) {
        return { valido: false, motivo: 'El texto debe tener entre 5 y 500 caracteres.' };
    }
    const palabras = textoLimpio.split(/\s+/); 
    if (palabras.some(p => p.length > 30)) {
        return { valido: false, motivo: 'El texto parece contener un enlace o caracteres sin sentido.' };
    }
    const vocales = textoLimpio.match(/[aeiouáéíóú]/gi);
    const numVocales = vocales ? vocales.length : 0;
    const ratioVocales = numVocales / textoLimpio.length;
    if (textoLimpio.length > 10 && ratioVocales < 0.1) { 
        return { valido: false, motivo: 'El texto parece incoherente.' };
    }
    if (!validarMensajeSeguro(textoLimpio)) {
         return { valido: false, motivo: 'No se permite compartir información de contacto o enlaces de pago.' };
    }
    return { valido: true, motivo: '' };
}

// --- NUEVO: Validador para Títulos de Artículo ---
function validarTituloArticulo(titulo) {
    if (!titulo) return { valido: false, motivo: 'El título no puede estar vacío.' };
    const tituloLimpio = titulo.trim();
    if (tituloLimpio.length < 10 || tituloLimpio.length > 80) {
        return { valido: false, motivo: 'El título debe tener entre 10 y 80 caracteres.' };
    }
    // Evita que el título sea solo números o mayormente números
    const soloNumeros = /^\d+$/;
    if (soloNumeros.test(tituloLimpio)) {
        return { valido: false, motivo: 'El título no puede ser solo números.' };
    }
    // Evita caracteres sin sentido o repetidos excesivamente
    const caracteresRepetidos = /(.)\1{4,}/; // Más de 4 caracteres iguales seguidos
    if (caracteresRepetidos.test(tituloLimpio)) {
        return { valido: false, motivo: 'El título contiene demasiados caracteres repetidos.' };
    }
    return { valido: true, motivo: '' };
}


// --- 5. Registro ---
app.post('/api/register', async (req, res) => {
    const { email, nombre_usuario, password } = req.body;
    if (!email || !nombre_usuario || !password) {
        return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    }
    try {
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);
        const connection = await mysql.createConnection(dbConfig);
        const sql = `
            INSERT INTO Usuarios (email, nombre_usuario, password_hash)
            VALUES (?, ?, ?)
        `;
        await connection.execute(sql, [email, nombre_usuario, password_hash]);
        await connection.end();
        res.status(201).json({ 
            success: true, 
            message: '¡Usuario registrado exitosamente!' 
        });
    } catch (error) {
        console.error('Error en el registro:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ 
                error: 'El email o nombre de usuario ya está en uso.' 
            });
        }
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 7. Login ---
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email y contraseña son obligatorios.' });
    }
    try {
        const connection = await mysql.createConnection(dbConfig);
        const sql = 'SELECT * FROM Usuarios WHERE email = ?';
        const [users] = await connection.execute(sql, [email]);
        if (users.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Usuario no encontrado.' });
        }
        const user = users[0];
        const esPasswordCorrecto = await bcrypt.compare(
            password,       
            user.password_hash  
        );
        if (!esPasswordCorrecto) {
            await connection.end();
            return res.status(401).json({ error: 'Contraseña incorrecta.' });
        }
        const payload = {
            usuario: { id: user.id, email: user.email, rol: user.rol }
        };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
        await connection.end();
        res.status(200).json({
            success: true,
            message: '¡Login exitoso!',
            token: token
        });
    } catch (error) {
        console.error('Error en el login:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
}); 


// --- 8. Publicar Artículo ---
app.post('/api/articulos', authMiddleware, upload.array('imagenes', 8), async (req, res) => {
    const { 
        titulo, descripcion, precio, categoria, condicion, 
        peso_paquete_kg, dimension_paquete_l_cm, 
        dimension_paquete_a_cm, dimension_paquete_h_cm
    } = req.body;
    const archivos = req.files;
    const vendedor_id = req.usuario.id; 

    // --- VALIDACIÓN ---
    const tituloValidation = validarTituloArticulo(titulo);
    if (!tituloValidation.valido) {
        return res.status(400).json({ error: tituloValidation.motivo });
    }
    if (!titulo || !precio || !categoria || !condicion) {
        return res.status(400).json({ error: 'Título, precio, categoría y condición son obligatorios.' });
    }
    if (!archivos || archivos.length < 3) {
        return res.status(400).json({ error: 'Se requiere un mínimo de 3 imágenes.' });
    }
    // --- FIN VALIDACIÓN ---

    let connection; 
    try {
        connection = await mysql.createConnection(dbConfig);
        await connection.beginTransaction();
        const sqlArticulo = `
            INSERT INTO Articulos 
            (
                vendedor_id, titulo, descripcion, precio, categoria, condicion, 
                estado, peso_paquete_kg, dimension_paquete_l_cm, 
                dimension_paquete_a_cm, dimension_paquete_h_cm
            ) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [resultArticulo] = await connection.execute(sqlArticulo, [
            vendedor_id, titulo, descripcion, precio, categoria, condicion,
            'Aprobado',
            peso_paquete_kg, dimension_paquete_l_cm, 
            dimension_paquete_a_cm, dimension_paquete_h_cm
        ]);
        const nuevoArticuloId = resultArticulo.insertId;
        const sqlImagen = `
            INSERT INTO Imagenes_Articulos (articulo_id, url_imagen, es_portada)
            VALUES (?, ?, ?)
        `;
        let urlPortada = '';
        for (let i = 0; i < archivos.length; i++) {
            const archivo = archivos[i];
            const urlImagen = `/uploads/${archivo.filename}`;
            let esPortada = false;
            if (i === 0) {
                esPortada = true;
                urlPortada = urlImagen;
            }
            await connection.execute(sqlImagen, [nuevoArticuloId, urlImagen, esPortada]);
        }
        const sqlUpdatePortada = `
            UPDATE Articulos SET url_portada = ? WHERE id = ?
        `;
        await connection.execute(sqlUpdatePortada, [urlPortada, nuevoArticuloId]);
        await connection.commit();
        res.status(201).json({ 
            success: true, 
            message: '¡Artículo publicado exitosamente!' 
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error al crear artículo con imágenes:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    } finally {
        if (connection) {
            await connection.end();
        }
    }
});


// --- 9. Listar Artículos (CORREGIDO) ---
app.get('/api/articulos', async (req, res) => {
    const { search, categoria, condicion } = req.query;
    try {
        const connection = await mysql.createConnection(dbConfig);
        let queryParams = ['Aprobado']; 
        let sql = `
            SELECT 
                Articulos.id, 
                Articulos.vendedor_id, -- <-- ¡AÑADIDO!
                Articulos.titulo, 
                Articulos.descripcion,
                Articulos.precio, 
                Articulos.categoria, 
                Articulos.condicion,
                Articulos.fecha_creacion, 
                Usuarios.nombre_usuario AS vendedor_nombre,
                Articulos.url_portada
            FROM 
                Articulos
            JOIN 
                Usuarios ON Articulos.vendedor_id = Usuarios.id
            WHERE 
                Articulos.estado = ? 
        `; 
        if (search) {
            sql += " AND Articulos.titulo LIKE ? ";
            queryParams.push(`%${search}%`); 
        }
        if (categoria) {
            sql += " AND Articulos.categoria = ? ";
            queryParams.push(categoria);
        }
        if (condicion) {
            sql += " AND Articulos.condicion = ? ";
            queryParams.push(condicion);
        }
        sql += " ORDER BY Articulos.fecha_creacion DESC ";
        const [articulos] = await connection.execute(sql, queryParams);
        await connection.end();
        res.status(200).json(articulos);
    } catch (error) {
        console.error('Error al obtener artículos:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 10. Detalle de Artículo ---
app.get('/api/articulos/:id', async (req, res) => {
    const { id } = req.params;
    let connection; 
    try {
        connection = await mysql.createConnection(dbConfig);
        const sqlArticulo = `
            SELECT 
                Articulos.*, 
                Usuarios.nombre_usuario AS vendedor_nombre 
            FROM Articulos
            JOIN Usuarios ON Articulos.vendedor_id = Usuarios.id
            WHERE Articulos.estado = 'Aprobado' AND Articulos.id = ?
        `;
        const [articulos] = await connection.execute(sqlArticulo, [id]);
        if (articulos.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Artículo no encontrado.' });
        }
        const articulo = articulos[0]; 
        const sqlImagenes = `
            SELECT id, url_imagen FROM Imagenes_Articulos
            WHERE articulo_id = ?
            ORDER BY es_portada DESC, id ASC
        `;
        const [imagenes] = await connection.execute(sqlImagenes, [id]);
        const sqlPreguntas = `
            SELECT 
                pr.*, 
                u_pregunta.nombre_usuario AS preguntador_nombre
            FROM 
                Preguntas_Respuestas pr
            JOIN 
                Usuarios u_pregunta ON pr.usuario_id = u_pregunta.id
            WHERE 
                pr.articulo_id = ?
            ORDER BY 
                pr.fecha_pregunta ASC
        `;
        const [preguntas] = await connection.execute(sqlPreguntas, [id]);
        await connection.end();
        const resultadoFinal = {
            ...articulo,
            imagenes: imagenes,
            preguntas: preguntas
        };
        res.status(200).json(resultadoFinal);
    } catch (error) {
        if (connection) {
            await connection.end();
        }
        console.error('Error al obtener el detalle del artículo:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 11. Toggle Favoritos ---
app.post('/api/articulos/:id/favorito', authMiddleware, async (req, res) => {
    const { id: articulo_id } = req.params;
    const usuario_id = req.usuario.id;
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const sqlCheck = "SELECT id FROM Favoritos WHERE usuario_id = ? AND articulo_id = ?";
        const [rows] = await connection.execute(sqlCheck, [usuario_id, articulo_id]);
        if (rows.length > 0) {
            const favorito_id = rows[0].id;
            const sqlDelete = "DELETE FROM Favoritos WHERE id = ?";
            await connection.execute(sqlDelete, [favorito_id]);
            await connection.end();
            res.status(200).json({ success: true, message: 'Artículo eliminado de favoritos.', estado: 'eliminado' });
        } else {
            const sqlInsert = "INSERT INTO Favoritos (usuario_id, articulo_id) VALUES (?, ?)";
            await connection.execute(sqlInsert, [usuario_id, articulo_id]);
            await connection.end();
            res.status(201).json({ success: true, message: 'Artículo añadido a favoritos.', estado: 'añadido' });
        }
    } catch (error) {
        if (connection) {
            await connection.end();
        }
        console.error('Error al gestionar favorito:', error);
        if (error.code === 'ER_DUP_ENTRY') {
             return res.status(409).json({ error: 'Este artículo ya está en tus favoritos.' });
        }
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 12. Listar Favoritos ---
app.get('/api/mis-favoritos', authMiddleware, async (req, res) => {
    const usuario_id = req.usuario.id;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const sql = `
            SELECT 
                Articulos.id, Articulos.titulo, Articulos.precio,
                Articulos.categoria, Articulos.condicion, Articulos.url_portada,
                Usuarios.nombre_usuario AS vendedor_nombre
            FROM 
                Favoritos
            JOIN 
                Articulos ON Favoritos.articulo_id = Articulos.id
            JOIN 
                Usuarios ON Articulos.vendedor_id = Usuarios.id
            WHERE 
                Favoritos.usuario_id = ?
            ORDER BY 
                Favoritos.fecha_creacion DESC
        `;
        const [articulosFavoritos] = await connection.execute(sql, [usuario_id]);
        await connection.end();
        res.status(200).json(articulosFavoritos);
    } catch (error) {
        console.error('Error al obtener favoritos:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 13. Publicar Pregunta Q&A ---
app.post('/api/articulos/:id/preguntas', authMiddleware, async (req, res) => {
    const { id: articulo_id } = req.params; 
    const { texto_pregunta } = req.body; 
    const usuario_id = req.usuario.id; 
    
    const validacion = validarTextoCoherente(texto_pregunta);
    if (!validacion.valido) {
        return res.status(400).json({ error: validacion.motivo });
    }
    try {
        const connection = await mysql.createConnection(dbConfig);
        const sql = `
            INSERT INTO Preguntas_Respuestas (articulo_id, usuario_id, texto_pregunta)
            VALUES (?, ?, ?)
        `;
        await connection.execute(sql, [articulo_id, usuario_id, texto_pregunta.trim()]);
        await connection.end();
        res.status(201).json({ success: true, message: 'Pregunta enviada.' });
    } catch (error) {
        console.error('Error al enviar pregunta:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 14. Publicar Respuesta Q&A ---
app.post('/api/preguntas/:pregunta_id/respuesta', authMiddleware, async (req, res) => {
    const { pregunta_id } = req.params; 
    const { texto_respuesta } = req.body; 
    const usuario_id_actual = req.usuario.id; 
    
    const validacion = validarTextoCoherente(texto_respuesta);
    if (!validacion.valido) {
        return res.status(400).json({ error: validacion.motivo });
    }
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const sqlVerificar = `
            SELECT Articulos.vendedor_id 
            FROM Preguntas_Respuestas
            JOIN Articulos ON Preguntas_Respuestas.articulo_id = Articulos.id
            WHERE Preguntas_Respuestas.id = ?
        `;
        const [rows] = await connection.execute(sqlVerificar, [pregunta_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Pregunta no encontrada.' });
        }
        const id_vendedor = rows[0].vendedor_id;
        if (id_vendedor !== usuario_id_actual) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para responder esta pregunta.' });
        }
        const sqlActualizar = `
            UPDATE Preguntas_Respuestas
            SET 
                texto_respuesta = ?,
                respuesta_del_vendedor_id = ?,
                fecha_respuesta = NOW()
            WHERE 
                id = ?
        `;
        await connection.execute(sqlActualizar, [texto_respuesta.trim(), usuario_id_actual, pregunta_id]);
        await connection.end();
        res.status(200).json({ success: true, message: 'Respuesta enviada.' });
    } catch (error) {
        if (connection) {
            await connection.end();
        }
        console.error('Error al enviar respuesta:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 15. Iniciar Chat Privado ---
app.post('/api/conversaciones/iniciar', authMiddleware, async (req, res) => {
    const { articulo_id } = req.body;
    const comprador_id = req.usuario.id; 
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const [articulos] = await connection.execute("SELECT vendedor_id FROM Articulos WHERE id = ?", [articulo_id]);
        if (articulos.length === 0) {
            return res.status(404).json({ error: 'Artículo no encontrado.' });
        }
        const vendedor_id = articulos[0].vendedor_id;
        if (comprador_id === vendedor_id) {
            return res.status(400).json({ error: 'No puedes iniciar un chat sobre tu propio artículo.' });
        }
        const sqlCheck = "SELECT id FROM Conversaciones WHERE articulo_id = ? AND comprador_id = ?";
        const [rows] = await connection.execute(sqlCheck, [articulo_id, comprador_id]);
        if (rows.length > 0) {
            await connection.end();
            return res.status(200).json({ conversacion_id: rows[0].id, message: 'Conversación existente encontrada.' });
        }
        const sqlInsert = "INSERT INTO Conversaciones (articulo_id, comprador_id, vendedor_id) VALUES (?, ?, ?)";
        const [result] = await connection.execute(sqlInsert, [articulo_id, comprador_id, vendedor_id]);
        await connection.end();
        res.status(201).json({ conversacion_id: result.insertId, message: 'Conversación creada.' });
    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al iniciar conversación:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 16. Listar Conversaciones ---
app.get('/api/conversaciones', authMiddleware, async (req, res) => {
    const usuario_id = req.usuario.id;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const sql = `
            SELECT 
                c.id,
                c.articulo_id,
                a.titulo AS articulo_titulo,
                a.url_portada AS articulo_portada,
                u_comprador.nombre_usuario AS comprador_nombre,
                u_vendedor.nombre_usuario AS vendedor_nombre,
                c.fecha_ultima_actividad
            FROM 
                Conversaciones c
            JOIN 
                Articulos a ON c.articulo_id = a.id
            JOIN 
                Usuarios u_comprador ON c.comprador_id = u_comprador.id
            JOIN 
                Usuarios u_vendedor ON c.vendedor_id = u_vendedor.id
            WHERE 
                c.comprador_id = ? OR c.vendedor_id = ?
            ORDER BY 
                c.fecha_ultima_actividad DESC
        `;
        const [conversaciones] = await connection.execute(sql, [usuario_id, usuario_id]);
        await connection.end();
        res.status(200).json(conversaciones);
    } catch (error) {
        console.error('Error al obtener conversaciones:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 17. Ver Mensajes ---
app.get('/api/conversaciones/:id/mensajes', authMiddleware, async (req, res) => {
    const { id: conversacion_id } = req.params;
    const usuario_id = req.usuario.id;
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const sqlCheck = "SELECT id FROM Conversaciones WHERE id = ? AND (comprador_id = ? OR vendedor_id = ?)";
        const [rows] = await connection.execute(sqlCheck, [conversacion_id, usuario_id, usuario_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para ver esta conversación.' });
        }
        const sqlSelect = `
            SELECT 
                m.id, 
                m.remitente_id, 
                m.texto_mensaje, 
                m.fecha_envio,
                u.nombre_usuario AS remitente_nombre
            FROM 
                Mensajes m
            JOIN
                Usuarios u ON m.remitente_id = u.id
            WHERE 
                m.conversacion_id = ?
            ORDER BY 
                m.fecha_envio ASC
        `;
        const [mensajes] = await connection.execute(sqlSelect, [conversacion_id]);
        await connection.end();
        res.status(200).json(mensajes);
    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al obtener mensajes:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 18. Enviar Mensaje ---
app.post('/api/conversaciones/:id/mensajes', authMiddleware, async (req, res) => {
    const { id: conversacion_id } = req.params;
    const remitente_id = req.usuario.id;
    const { texto_mensaje } = req.body;
    if (!texto_mensaje) {
        return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
    }
    if (!validarMensajeSeguro(texto_mensaje)) {
        return res.status(400).json({ 
            error: 'Mensaje bloqueado. No se permite compartir información de contacto o enlaces de pago externo.' 
        });
    }
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        await connection.beginTransaction();
        const sqlCheck = "SELECT id FROM Conversaciones WHERE id = ? AND (comprador_id = ? OR vendedor_id = ?)";
        const [rows] = await connection.execute(sqlCheck, [conversacion_id, remitente_id, remitente_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para enviar mensajes a esta conversación.' });
        }
        const sqlInsert = "INSERT INTO Mensajes (conversacion_id, remitente_id, texto_mensaje) VALUES (?, ?, ?)";
        await connection.execute(sqlInsert, [conversacion_id, remitente_id, texto_mensaje]);
        const sqlUpdate = "UPDATE Conversaciones SET fecha_ultima_actividad = NOW() WHERE id = ?";
        await connection.execute(sqlUpdate, [conversacion_id]);
        await connection.commit();
        await connection.end();
        res.status(201).json({ success: true, message: 'Mensaje enviado.' });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error al enviar mensaje:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 19. Eliminar Artículo ---
app.delete('/api/articulos/:id', authMiddleware, async (req, res) => {
    const { id: articulo_id } = req.params;
    const usuario_id_actual = req.usuario.id;
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const sqlCheck = "SELECT vendedor_id FROM Articulos WHERE id = ?";
        const [rows] = await connection.execute(sqlCheck, [articulo_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Artículo no encontrado.' });
        }
        const id_vendedor = rows[0].vendedor_id;
        if (id_vendedor !== usuario_id_actual) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para eliminar este artículo.' });
        }
        const sqlDelete = "DELETE FROM Articulos WHERE id = ?";
        await connection.execute(sqlDelete, [articulo_id]);
        await connection.end();
        res.status(200).json({ success: true, message: 'Artículo eliminado exitosamente.' });
    } catch (error) {
        if (connection) {
            await connection.end();
        }
        console.error('Error al eliminar artículo:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 20. Actualizar Artículo (CORREGIDO) ---
app.put('/api/articulos/:id', authMiddleware, async (req, res) => {
    
    // ID del artículo de la URL
    const { id: articulo_id } = req.params;
    // ID del usuario que hace la petición (del token)
    const usuario_id_actual = req.usuario.id;

    // Nuevos datos de texto del formulario
    const { 
        titulo, descripcion, precio, categoria, condicion, 
        peso_paquete_kg, dimension_paquete_l_cm, 
        dimension_paquete_a_cm, dimension_paquete_h_cm
    } = req.body;

    // Validación simple
    if (!titulo || !precio || !categoria || !condicion) {
        return res.status(400).json({ error: 'Título, precio, categoría y condición son obligatorios.' });
    }

    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        
        // --- Verificación de Seguridad ---
        const sqlCheck = "SELECT vendedor_id FROM Articulos WHERE id = ?";
        const [rows] = await connection.execute(sqlCheck, [articulo_id]);

        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Artículo no encontrado.' });
        }

        const id_vendedor = rows[0].vendedor_id;
        if (id_vendedor !== usuario_id_actual) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para editar este artículo.' });
        }
        // --- Fin de la Verificación ---

        // 3. Si todo está bien, procedemos a actualizar
        // (¡¡LÍNEA "estado = 'Pendiente'" ELIMINADA!!)
        const sqlUpdate = `
            UPDATE Articulos 
            SET
                titulo = ?,
                descripcion = ?,
                precio = ?,
                categoria = ?,
                condicion = ?,
                peso_paquete_kg = ?,
                dimension_paquete_l_cm = ?,
                dimension_paquete_a_cm = ?,
                dimension_paquete_h_cm = ? 
            WHERE
                id = ?
        `;
        
        await connection.execute(sqlUpdate, [
            titulo, descripcion, precio, categoria, condicion, 
            peso_paquete_kg, dimension_paquete_l_cm, 
            dimension_paquete_a_cm, dimension_paquete_h_cm,
            articulo_id
        ]);
        
        await connection.end();
        res.status(200).json({ success: true, message: 'Artículo actualizado exitosamente.' });

    } catch (error) {
        if (connection) {
            await connection.end();
        }
        console.error('Error al actualizar artículo:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- NUEVO: Añadir Imágenes a un Artículo Existente ---
app.post('/api/articulos/:id/imagenes', authMiddleware, upload.array('nuevas_imagenes', 8), async (req, res) => {
    const { id: articulo_id } = req.params;
    const usuario_id = req.usuario.id;
    const archivos = req.files;

    if (!archivos || archivos.length === 0) {
        return res.status(400).json({ error: 'No se seleccionaron imágenes nuevas.' });
    }

    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        
        const [rows] = await connection.execute("SELECT vendedor_id FROM Articulos WHERE id = ?", [articulo_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Artículo no encontrado.' });
        }
        if (rows[0].vendedor_id !== usuario_id) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para añadir imágenes a este artículo.' });
        }

        const sqlImagen = `INSERT INTO Imagenes_Articulos (articulo_id, url_imagen, es_portada) VALUES (?, ?, ?)`;
        for (const archivo of archivos) {
            const urlImagen = `/uploads/${archivo.filename}`;
            await connection.execute(sqlImagen, [articulo_id, urlImagen, false]); // 'es_portada' es false para imágenes nuevas
        }

        await connection.end();
        res.status(201).json({ success: true, message: 'Imágenes añadidas correctamente.' });

    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al añadir imágenes:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

// --- NUEVO: Eliminar una Imagen de un Artículo ---
app.delete('/api/articulos/imagenes/:imagen_id', authMiddleware, async (req, res) => {
    const { imagen_id } = req.params;
    const usuario_id = req.usuario.id;

    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);

        const sqlCheck = `
            SELECT i.url_imagen, a.vendedor_id 
            FROM Imagenes_Articulos i
            JOIN Articulos a ON i.articulo_id = a.id
            WHERE i.id = ?
        `;
        const [rows] = await connection.execute(sqlCheck, [imagen_id]);

        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Imagen no encontrada.' });
        }

        const { url_imagen, vendedor_id } = rows[0];
        if (vendedor_id !== usuario_id) {
            await connection.end();
            return res.status(403).json({ error: 'No tienes permiso para eliminar esta imagen.' });
        }
        
        // No permitir eliminar la portada
        const [isPortada] = await connection.execute("SELECT es_portada FROM Imagenes_Articulos WHERE id = ?", [imagen_id]);
        if(isPortada[0].es_portada){
             await connection.end();
            return res.status(400).json({ error: 'No se puede eliminar la imagen de portada.' });
        }


        const filePath = path.join(__dirname, url_imagen);
        await fs.unlink(filePath).catch(err => console.error(`Fallo al eliminar archivo: ${filePath}`, err)); // Intenta eliminar, si falla solo loguea

        const sqlDelete = "DELETE FROM Imagenes_Articulos WHERE id = ?";
        await connection.execute(sqlDelete, [imagen_id]);
        
        await connection.end();
        res.status(200).json({ success: true, message: 'Imagen eliminada correctamente.' });

    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al eliminar imagen:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});




// --- 21. Crear Orden de PayPal ---
app.post('/api/pagos/crear-orden', authMiddleware, async (req, res) => {
    const { articulo_id } = req.body;
    if (!articulo_id) {
        return res.status(400).json({ error: 'Falta el ID del artículo.' });
    }
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const [articulos] = await connection.execute("SELECT * FROM Articulos WHERE id = ?", [articulo_id]);
        
        if (articulos.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Artículo no encontrado.' });
        }
        const articulo = articulos[0];
        const montoTotal = articulo.precio; 

        const request = new paypal.orders.OrdersCreateRequest();
        request.prefer("return=representation");
        request.requestBody({
            intent: 'CAPTURE', 
            purchase_units: [{
                amount: {
                    currency_code: 'USD',
                    value: montoTotal.toString() 
                },
                description: `Compra de: ${articulo.titulo}`
            }]
        });
        const order = await paypalClient.execute(request);

        const sqlTransaccion = `
            INSERT INTO Transacciones 
            (articulo_id, comprador_id, vendedor_id, precio_articulo, costo_envio, comision_plataforma, monto_total_pagado, pasarela_pago_id, estado)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        await connection.execute(sqlTransaccion, [
            articulo.id, 
            req.usuario.id, 
            articulo.vendedor_id, 
            articulo.precio, 
            0, 
            0, 
            montoTotal,
            order.result.id, 
            'Pendiente'
        ]);
        await connection.end();
        res.status(201).json({ orderID: order.result.id });
    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al crear orden PayPal:', error);
        res.status(500).json({ error: 'Error al iniciar el pago con PayPal.' });
    }
});


// --- 22. Capturar Orden de PayPal ---
app.post('/api/pagos/capturar-orden', authMiddleware, async (req, res) => {
    const { orderID } = req.body;
    if (!orderID) {
        return res.status(400).json({ error: 'Falta el Order ID.' });
    }
    let connection;
    try {
        const request = new paypal.orders.OrdersCaptureRequest(orderID);
        request.requestBody({});
        const capture = await paypalClient.execute(request);
        connection = await mysql.createConnection(dbConfig);
        
        if (capture.result.status === 'COMPLETED') {
            const sqlUpdate = "UPDATE Transacciones SET estado = 'Pagado', fecha_pago = NOW() WHERE pasarela_pago_id = ?";
            await connection.execute(sqlUpdate, [orderID]);
            await connection.end();
            res.status(200).json({ success: true, message: 'Pago completado exitosamente.' });
        } else {
            await connection.end();
            res.status(400).json({ error: 'El pago no se pudo completar.' });
        }
    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al capturar orden PayPal:', error);
        res.status(500).json({ error: 'Error al procesar el pago.' });
    }
});


// --- 23. Generar Envío (Simulado) ---
app.post('/api/envios/generar', authMiddleware, async (req, res) => {
    const { articulo_id } = req.body;
    const vendedor_id = req.usuario.id;
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const sqlBuscar = `
            SELECT id FROM Transacciones 
            WHERE articulo_id = ? AND vendedor_id = ? AND estado = 'Pagado'
        `;
        const [rows] = await connection.execute(sqlBuscar, [articulo_id, vendedor_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'No se encontró una transacción pagada para este artículo.' });
        }
        const transaccion_id = rows[0].id;
        const numeroRastreoFalso = `TRACK-${Math.floor(Math.random() * 1000000000)}`;
        const sqlUpdate = `
            UPDATE Transacciones 
            SET 
                estado = 'Enviado', 
                numero_rastreo = ?, 
                fecha_envio = NOW()
            WHERE id = ?
        `;
        await connection.execute(sqlUpdate, [numeroRastreoFalso, transaccion_id]);
        await connection.end();
        res.status(200).json({ 
            success: true, 
            message: 'Guía de envío generada exitosamente.',
            tracking_number: numeroRastreoFalso,
            estado: 'Enviado'
        });
    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al generar envío:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 24. Verificar Compra ---
app.get('/api/transacciones/verificar-compra/:articulo_id', authMiddleware, async (req, res) => {
    const { articulo_id } = req.params;
    const comprador_id = req.usuario.id;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const sql = `
            SELECT id, estado, pasarela_pago_id 
            FROM Transacciones 
            WHERE articulo_id = ? AND comprador_id = ?
            ORDER BY id DESC LIMIT 1
        `;
        const [rows] = await connection.execute(sql, [articulo_id, comprador_id]);
        await connection.end();
        if (rows.length > 0) {
            res.json({ comprado: true, transaccion: rows[0] });
        } else {
            res.json({ comprado: false });
        }
    } catch (error) {
        console.error('Error al verificar compra:', error);
        res.status(500).json({ error: 'Error interno.' });
    }
});


// --- 25. Abrir Disputa ---
app.post('/api/disputas', authMiddleware, async (req, res) => {
    const { transaccion_id, motivo, descripcion } = req.body;
    const usuario_id = req.usuario.id;
    if (!motivo || !descripcion) {
        return res.status(400).json({ error: 'Debes indicar un motivo y una descripción.' });
    }
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        await connection.beginTransaction();
        const sqlCheck = "SELECT id, estado FROM Transacciones WHERE id = ? AND comprador_id = ?";
        const [rows] = await connection.execute(sqlCheck, [transaccion_id, usuario_id]);
        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Transacción no encontrada.' });
        }
        const estadoActual = rows[0].estado;
        if (['Pendiente', 'En Disputa', 'Reembolsado'].includes(estadoActual)) {
            await connection.end();
            return res.status(400).json({ error: 'No se puede abrir disputa en el estado actual: ' + estadoActual });
        }
        const sqlDisputa = `
            INSERT INTO Disputas (transaccion_id, usuario_id, motivo, descripcion)
            VALUES (?, ?, ?, ?)
        `;
        await connection.execute(sqlDisputa, [transaccion_id, usuario_id, motivo, descripcion]);
        const sqlFreeze = "UPDATE Transacciones SET estado = 'En Disputa' WHERE id = ?";
        await connection.execute(sqlFreeze, [transaccion_id]);
        await connection.commit();
        await connection.end();
        res.status(201).json({ success: true, message: 'Disputa abierta. Los fondos han sido congelados.' });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error al abrir disputa:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});


// --- 26. NUEVO: Crear Calificación y Actualizar Reputación (RF-012) ---
app.post('/api/calificaciones', authMiddleware, async (req, res) => {
    const { transaccion_id, puntuacion, comentario } = req.body;
    const autor_id = req.usuario.id;

    if (!puntuacion || puntuacion < 1 || puntuacion > 5) {
        return res.status(400).json({ error: 'Puntuación inválida (debe ser 1-5).' });
    }

    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        await connection.beginTransaction();

        // 1. Verificar que la transacción existe y está terminada (Pagada, Enviada, Completada)
        const sqlTx = "SELECT comprador_id, vendedor_id, estado FROM Transacciones WHERE id = ?";
        const [rows] = await connection.execute(sqlTx, [transaccion_id]);

        if (rows.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Transacción no encontrada.' });
        }
        const tx = rows[0];
        
        // Determinar a QUIÉN estamos calificando
        let destino_id;
        if (autor_id === tx.comprador_id) {
            destino_id = tx.vendedor_id; // Comprador califica Vendedor
        } else if (autor_id === tx.vendedor_id) {
            destino_id = tx.comprador_id; // Vendedor califica Comprador
        } else {
            await connection.end();
            return res.status(403).json({ error: 'No participaste en esta transacción.' });
        }

        // 2. Insertar la calificación
        const sqlInsert = `
            INSERT INTO Calificaciones (transaccion_id, autor_id, usuario_destino_id, puntuacion, comentario)
            VALUES (?, ?, ?, ?, ?)
        `;
        // Si ya calificó, esto fallará por la UNIQUE KEY (lo manejamos en el catch)
        await connection.execute(sqlInsert, [transaccion_id, autor_id, destino_id, puntuacion, comentario]);

        // 3. RE-CALCULAR el promedio del usuario destino (RF-012)
        const sqlStats = `
            SELECT AVG(puntuacion) as promedio, COUNT(*) as total 
            FROM Calificaciones 
            WHERE usuario_destino_id = ?
        `;
        const [stats] = await connection.execute(sqlStats, [destino_id]);
        
        const nuevoPromedio = stats[0].promedio || 5.0; // Default 5 si es la primera
        const nuevoTotal = stats[0].total || 0;

        // 4. Actualizar la tabla Usuarios
        const sqlUpdateUser = `
            UPDATE Usuarios 
            SET reputacion_score = ?, total_valoraciones = ? 
            WHERE id = ?
        `;
        await connection.execute(sqlUpdateUser, [nuevoPromedio, nuevoTotal, destino_id]);

        await connection.commit();
        await connection.end();

        res.status(201).json({ success: true, message: 'Calificación enviada.' });

    } catch (error) {
        if (connection) await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Ya has calificado esta transacción.' });
        }
        console.error('Error al calificar:', error);
        res.status(500).json({ error: 'Error interno.' });
    }
});


// --- 27. NUEVO: Obtener Perfil Público con Reputación (RF-012) ---
app.get('/api/usuarios/:id/perfil', async (req, res) => {
    const { id } = req.params;
    try {
        const connection = await mysql.createConnection(dbConfig);
        
        // Obtenemos datos básicos y reputación
        const sqlUser = `
            SELECT id, nombre_usuario, biografia, url_foto_perfil, url_banner, 
                   reputacion_score, total_valoraciones, fecha_creacion
            FROM Usuarios WHERE id = ?
        `;
        const [users] = await connection.execute(sqlUser, [id]);
        
        if (users.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Usuario no encontrado.' });
        }
        const user = users[0];

        // Opcional: Obtener las últimas 5 calificaciones recibidas
        const sqlReviews = `
            SELECT c.puntuacion, c.comentario, c.fecha_creacion, u.nombre_usuario as autor
            FROM Calificaciones c
            JOIN Usuarios u ON c.autor_id = u.id
            WHERE c.usuario_destino_id = ?
            ORDER BY c.fecha_creacion DESC LIMIT 5
        `;
        const [reviews] = await connection.execute(sqlReviews, [id]);
        
        await connection.end();
        
        res.json({ ...user, ultimas_calificaciones: reviews });

    } catch (error) {
        console.error('Error al obtener perfil:', error);
        res.status(500).json({ error: 'Error interno.' });
    }
});

// --- 28. NUEVO: Actualizar Perfil de Usuario (RF-017) ---
// Usamos 'upload.fields' porque recibimos dos archivos con nombres diferentes
app.put('/api/usuarios/perfil', authMiddleware, upload.fields([
    { name: 'foto_perfil', maxCount: 1 },
    { name: 'banner', maxCount: 1 }
]), async (req, res) => {
    
    const usuario_id = req.usuario.id;
    const { biografia } = req.body;
    const archivos = req.files || {}; // req.files es un objeto aquí, no un array

    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);

        // Construimos la consulta dinámicamente
        // Solo actualizamos los campos que el usuario haya enviado
        let camposAActualizar = [];
        let valores = [];

        if (biografia !== undefined) {
            camposAActualizar.push("biografia = ?");
            valores.push(biografia);
        }

        // Si subió foto de perfil...
        if (archivos['foto_perfil'] && archivos['foto_perfil'][0]) {
            const urlFoto = `/uploads/${archivos['foto_perfil'][0].filename}`;
            camposAActualizar.push("url_foto_perfil = ?");
            valores.push(urlFoto);
        }

        // Si subió banner...
        if (archivos['banner'] && archivos['banner'][0]) {
            const urlBanner = `/uploads/${archivos['banner'][0].filename}`;
            camposAActualizar.push("url_banner = ?");
            valores.push(urlBanner);
        }

        // Si no envió nada para cambiar, terminamos
        if (camposAActualizar.length === 0) {
            await connection.end();
            return res.status(400).json({ error: 'No se enviaron datos para actualizar.' });
        }

        // Añadimos el ID al final de los valores
        valores.push(usuario_id);

        const sql = `UPDATE Usuarios SET ${camposAActualizar.join(', ')} WHERE id = ?`;
        
        await connection.execute(sql, valores);
        await connection.end();

        res.status(200).json({ success: true, message: 'Perfil actualizado correctamente.' });

    } catch (error) {
        if (connection) await connection.end();
        console.error('Error al actualizar perfil:', error);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
});

// --- 28. NUEVO: Historial de Transacciones (Dashboard) ---
app.get('/api/transacciones/historial', authMiddleware, async (req, res) => {
    const usuario_id = req.usuario.id;

    try {
        const connection = await mysql.createConnection(dbConfig);
        
        // Obtenemos la transacción con datos del artículo y del "otro" usuario
        const sql = `
            SELECT 
                t.id, t.articulo_id, t.comprador_id, t.vendedor_id,
                t.monto_total_pagado, t.estado, t.fecha_creacion, t.numero_rastreo,
                a.titulo, a.url_portada,
                u_comp.nombre_usuario AS comprador_nombre,
                u_vend.nombre_usuario AS vendedor_nombre
            FROM Transacciones t
            JOIN Articulos a ON t.articulo_id = a.id
            JOIN Usuarios u_comp ON t.comprador_id = u_comp.id
            JOIN Usuarios u_vend ON t.vendedor_id = u_vend.id
            WHERE t.comprador_id = ? OR t.vendedor_id = ?
            ORDER BY t.fecha_creacion DESC
        `;

        const [rows] = await connection.execute(sql, [usuario_id, usuario_id]);
        await connection.end();

        res.json(rows);

    } catch (error) {
        console.error('Error al obtener historial:', error);
        res.status(500).json({ error: 'Error interno.' });
    }
});

// --- 6. Iniciar el Servidor ---
app.listen(PORT, () => {
    console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
    console.log(`Archivos públicos disponibles en http://localhost:${PORT}/uploads`);
});