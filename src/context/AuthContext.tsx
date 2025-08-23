import React, { createContext, useContext, useState, useEffect } from 'react';
import { getItem, setItem, deleteItem } from '../utils/secureStore';
import { apiClient, login, register } from '../services/api';
import { analytics } from '../utils/analytics';

const TOKEN_KEY = 'auth_token';
const USERNAME_KEY = 'auth_username';

// 1. Define the shape of the context data
// This interface describes what values and functions we will provide
interface AuthContextData {
  token: string | null;
  username: string | null;
  isAuthenticated: boolean;
  loggedIn: boolean; // Alias for isAuthenticated for backward compatibility
  isLoading: boolean; // To show a loading spinner on app startup
  signIn: (username: string, password: string) => Promise<void>;
  signUp: (username: string, password: string, email?: string) => Promise<void>;
  signOut: () => void;
}

// 2. Create the context with a default value
// The '!' tells TypeScript that we will provide a value later (in the Provider)
export const AuthContext = createContext<AuthContextData>(null!);

// 3. Create the AuthProvider component
// This component will wrap our app and provide the context value
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 4. Check for a stored token on app startup
  useEffect(() => {
    const loadToken = async () => {
      try {
        const [storedToken, storedUsername] = await Promise.all([
          getItem(TOKEN_KEY),
          getItem(USERNAME_KEY)
        ]);
        if (storedToken) {
          setToken(storedToken);
          // Set the token for all future API requests
          apiClient.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        }
        if (storedUsername) {
          setUsername(storedUsername);
          analytics.identify(storedUsername, { username: storedUsername });
        }
      } catch (e) {
        console.error("Failed to load auth data.", e);
      } finally {
        setIsLoading(false);
      }
    };

    loadToken();
  }, []);

  // 5. Implement the signIn function
  const signIn = async (username: string, password: string) => {
    try {
      // Call the login function from our API service
      const response = await login(username, password);
      const newToken = response.data; // The backend returns the token directly

      // Update state
      setToken(newToken);
      setUsername(username);

      // Set the token for all future API requests
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      // Store the token securely
      await setItem(TOKEN_KEY, newToken);
      await setItem(USERNAME_KEY, username);

      // Identify user for analytics
      analytics.identify(username, { username });
    } catch (error) {
      console.error("Sign in failed", error);
      // Here you could set an error state to show a message to the user
      throw error; // Re-throw error to be handled by the UI
    }
  };

  // 6. Implement the signUp function
  const signUp = async (username: string, password: string, email?: string) => {
    try {
      // 1. Register the user (no token returned)
      await register(username, password, email);

      // 2. Immediately log in to obtain JWT and reuse existing logic
      await signIn(username, password);
    } catch (error) {
      console.error("Sign up failed", error);
      throw error; // Re-throw error so UI can handle it
    }
  };

  // 7. Implement the signOut function
  const signOut = async () => {
    // Clear the token and username from state
    setToken(null);
    setUsername(null);
    
    // Remove the token from the api client's headers
    delete apiClient.defaults.headers.common['Authorization'];

    // Delete the token from secure storage
    await Promise.all([
      deleteItem(TOKEN_KEY),
      deleteItem(USERNAME_KEY),
      deleteItem('currentMatchId') // Clear any stored ongoing match when user logs out
    ]);
  };

  // 8. Define the value to be provided by the context
  const value = {
    token,
    username,
    isAuthenticated: !!token, // A user is authenticated if there is a token
    loggedIn: !!token, // Alias for isAuthenticated for backward compatibility
    isLoading,
    signIn,
    signUp,
    signOut,
  };

  // 9. Return the provider with the value
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// 10. Create a custom hook for easy consumption of the context
// This simplifies using the context in other components
export const useAuth = () => {
  return useContext(AuthContext);
};