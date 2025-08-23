// Authentication hooks
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Additional auth-related hooks can be added here
// export const useLogin = () => { ... };
// export const useLogout = () => { ... };
// export const useRegister = () => { ... }; 