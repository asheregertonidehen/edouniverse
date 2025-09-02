import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';

const Header: React.FC = () => {
  const location = useLocation();
  const { currentUser, logout } = useAuth();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  };

  return (
    <header className="header">
      <nav className="nav">
        <div className="nav-left">
          <Link to="/lessons">
            <button 
              className={`nav-button ${isActive('/lessons') ? 'active' : ''}`}
            >
              Lessons
            </button>
          </Link>
          <Link to="/profile">
            <button 
              className={`nav-button ${isActive('/profile') ? 'active' : ''}`}
            >
              Profile
            </button>
          </Link>
          <Link to="/create">
            <button 
              className={`nav-button ${isActive('/create') ? 'active' : ''}`}
            >
              Create
            </button>
          </Link>
          <Link to="/record">
            <button 
              className={`nav-button ${isActive('/record') ? 'active' : ''}`}
            >
              Record
            </button>
          </Link>
        </div>
        
        <div className="nav-right">
          {currentUser ? (
            <div className="user-info">
              <span className="user-email">{currentUser.email}</span>
              <button 
                onClick={handleLogout}
                className="auth-nav-button logout-button"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/signin">
                <button className="auth-nav-button signin-button">
                  Sign In
                </button>
              </Link>
              <Link to="/signup">
                <button className="auth-nav-button signup-button">
                  Sign Up
                </button>
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
