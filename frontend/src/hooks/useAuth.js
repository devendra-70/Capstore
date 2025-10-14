import { useContext } from 'react';
// Corrected the import path to use .jsx
import AuthContext from '../context/AuthContext.jsx';

const useAuth = () => {
    return useContext(AuthContext);
};

export default useAuth;