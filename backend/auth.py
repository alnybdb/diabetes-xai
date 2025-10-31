import sqlite3
from flask import Blueprint, request, jsonify, g, url_for
from werkzeug.security import generate_password_hash, check_password_hash
from itsdangerous import URLSafeTimedSerializer, SignatureExpired, BadSignature
from flask_mail import Mail, Message
import base64


auth_bp = Blueprint('auth', __name__)

DATABASE = 'database.db'

# Configure Flask-Mail settings (update with your credentials)
# You can also set these via app.config in your main app file.
MAIL_SETTINGS = {
    "MAIL_SERVER": "smtp.mail.yahoo.com",
    "MAIL_PORT": 587,
    "MAIL_USE_TLS": True,
    "MAIL_USERNAME": "diabetesprediction@yahoo.com",
    "MAIL_PASSWORD": "helloworld1991"
}

# Create a serializer for generating tokens
serializer = None  # Will be set in init_mail

def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row
    return db

def init_db():
    """Initialize the database and create the users table."""
    db = get_db()
    cursor = db.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT,
            password TEXT NOT NULL
        )
    ''')
    db.commit()

@auth_bp.teardown_app_request
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

# Initialize Flask-Mail and serializer. Call this from your main app.
def init_mail(app):
    global serializer
    for key, value in MAIL_SETTINGS.items():
        app.config[key] = value
    mail = Mail(app)
    serializer = URLSafeTimedSerializer(app.config['SECRET_KEY'])
    return mail

@auth_bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if not username or not password:
        return jsonify({'error': 'Missing username or password'}), 400

    db = get_db()
    try:
        db.execute(
            "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
            (username, email, generate_password_hash(password))
        )
        db.commit()
        return jsonify({'message': 'User created successfully'}), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Username already exists'}), 400

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({'error': 'Missing username or password'}), 400

    db = get_db()
    cur = db.execute("SELECT * FROM users WHERE username = ?", (username,))
    user = cur.fetchone()

    if user and check_password_hash(user['password'], password):
        # Return additional user details (email and username)
        return jsonify({
            'message': 'Login successful',
            'username': user['username'],
            'email': user['email']
        }), 200
    else:
        return jsonify({'error': 'Invalid credentials'}), 401
    

@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    """
    Endpoint for initiating password reset.
    Expected JSON payload: { "email": "user@example.com" }
    """
    data = request.get_json()
    email = data.get('email')
    if not email:
        return jsonify({'error': 'Missing email address'}), 400

    db = get_db()
    cur = db.execute("SELECT * FROM users WHERE email = ?", (email,))
    user = cur.fetchone()

    if user:
        # Generate a token (valid for 1 hour)
        token = serializer.dumps(email, salt='password-reset-salt')
        reset_link = url_for('auth.reset_password', token=token, _external=True)
        # Send email (make sure mail is initialized in your main app)
        msg = Message("Password Reset Request",
                      sender=MAIL_SETTINGS["MAIL_USERNAME"],
                      recipients=[email])
        msg.body = f"Click the following link to reset your password. This link is valid for 1 hour:\n{reset_link}"
        # Note: In production, handle mail.send exceptions.
        from flask import current_app
        mail = current_app.extensions.get('mail')
        mail.send(msg)
        return jsonify({'message': 'Password reset link sent to your email'}), 200
    else:
        return jsonify({'error': 'Email not found'}), 404

@auth_bp.route('/reset-password/<token>', methods=['POST'])
def reset_password(token):
    """
    Endpoint for resetting the password.
    Expected JSON payload: { "new_password": "newpassword" }
    """
    data = request.get_json()
    new_password = data.get('new_password')
    if not new_password:
        return jsonify({'error': 'Missing new password'}), 400

    try:
        email = serializer.loads(token, salt='password-reset-salt', max_age=3600)
    except SignatureExpired:
        return jsonify({'error': 'The token has expired'}), 400
    except BadSignature:
        return jsonify({'error': 'Invalid token'}), 400

    db = get_db()
    db.execute("UPDATE users SET password = ? WHERE email = ?",
               (generate_password_hash(new_password), email))
    db.commit()
    return jsonify({'message': 'Password has been reset successfully'}), 200
