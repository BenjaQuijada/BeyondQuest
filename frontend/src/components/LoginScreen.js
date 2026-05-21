import React, { useState } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { LogIn, UserPlus, KeyRound, Mail } from 'lucide-react';
import './LoginScreen.css';

const LoginScreen = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleManualLogin = (e) => {
    e.preventDefault();
    // Temporary mock login for development
    if (email) {
      onLogin({
        id: email,
        name: email.split('@')[0],
        email: email,
        provider: 'manual'
      });
    }
  };

  const handleGoogleSuccess = (credentialResponse) => {
    console.log("Google Credential:", credentialResponse);
    // In a real app, send credentialResponse.credential to backend for verification
    // For now, we decode it partially or just pass a mock user
    
    // We can extract info from the JWT token (simple base64 decode for frontend display)
    try {
      const payload = credentialResponse.credential.split('.')[1];
      const decodedInfo = JSON.parse(atob(payload));
      onLogin({
        id: decodedInfo.sub,
        name: decodedInfo.name,
        email: decodedInfo.email,
        picture: decodedInfo.picture,
        provider: 'google'
      });
    } catch (e) {
      console.error("Failed to decode token", e);
      onLogin({ id: 'google_user', name: 'Google User', provider: 'google' });
    }
  };

  const handleGoogleError = () => {
    console.log('Login Failed');
  };

  return (
    <div className="login-container">
      <div className="login-background-elements">
        <div className="glow-orb orb-1"></div>
        <div className="glow-orb orb-2"></div>
        <div className="glow-orb orb-3"></div>
      </div>
      
      <div className="login-card-wrapper">
        <div className="login-header-text">
          <img 
            src="/logo192.png" 
            alt="BeyondQuest Logo" 
            className="logo-beyondquest" 
            style={{ width: '80px', height: '80px', marginBottom: '15px' }} 
          />
          <h1 className="bq-title">BeyondQuest</h1>
          <p className="bq-subtitle">Plataforma de Aprendizaje Avanzado</p>
        </div>

        <div className="login-card">
          <div className="login-tabs">
            <button 
              className={`login-tab ${isLogin ? 'active' : ''}`}
              onClick={() => setIsLogin(true)}
            >
              <LogIn size={18} /> Iniciar Sesión
            </button>
            <button 
              className={`login-tab ${!isLogin ? 'active' : ''}`}
              onClick={() => setIsLogin(false)}
            >
              <UserPlus size={18} /> Registrarse
            </button>
          </div>

          <form className="login-form" onSubmit={handleManualLogin}>
            <div className="input-group">
              <label>Correo Electrónico</label>
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input 
                  type="email" 
                  className="input-neon" 
                  placeholder="ejemplo@correo.com" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label>Contraseña</label>
              <div className="input-with-icon">
                <KeyRound size={18} className="input-icon" />
                <input 
                  type="password" 
                  className="input-neon" 
                  placeholder="••••••••" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary-neon">
              {isLogin ? 'Entrar a la Plataforma' : 'Crear Cuenta'}
            </button>
          </form>

          <div className="divider">
            <span>O continúa con</span>
          </div>

          <div className="social-login">
            {/* GOOGLE CLIENT ID: Requires valid client ID from Google Cloud Console */}
            <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID || "333395513890-gnl808re4ehv689f4hrb5j9osmk4peqb.apps.googleusercontent.com"}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                theme="filled_black"
                shape="rectangular"
                size="large"
                text={isLogin ? "signin_with" : "signup_with"}
                width="100%"
              />
            </GoogleOAuthProvider>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
