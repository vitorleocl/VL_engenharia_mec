import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut as fbSignOut, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { isFirestoreWriteQuotaBlocked, isQuotaExceededError, markFirestoreWriteQuotaBlocked } from '../lib/firestoreUtils';
import { Usuario, SolicitacaoAcesso } from '../types';

interface AuthContextType {
  currentUser: Usuario | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  isOnline: boolean;
  unauthorizedAttempt: string | null;
  authError: string | null;
  pendingGoogleUser: { uid: string; email: string; nome: string } | null;
  loginWithGoogle: () => Promise<void>;
  loginAsMasterDirect: () => Promise<void>;
  solicitarAcesso: (motivo?: string) => Promise<boolean>;
  /** Atualiza em memória os dados do usuário logado (usado após edição de perfil). */
  atualizarPerfilAtual: (dados: Partial<Usuario>) => void;
  logout: () => Promise<void>;
  clearUnauthorized: () => void;
  clearAuthError: () => void;
}

export const MASTER_EMAIL = 'vitorleonardocl@gmail.com';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<Usuario | null>(() => {
    // Restaura a sessão apenas se o usuário tiver feito login
    const saved = localStorage.getItem('vl_current_user');
    if (saved) {
      try { 
        return JSON.parse(saved);
      } catch { 
        return null; 
      }
    }
    return null;
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [unauthorizedAttempt, setUnauthorizedAttempt] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<{ uid: string; email: string; nome: string } | null>(null);

  // Monitoramento online / offline
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Processa retorno de autenticação por redirecionamento do Google (caso pop-up tenha sido bloqueado)
  useEffect(() => {
    if (!auth) return;
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          console.log('[Auth] Autenticação por redirecionamento bem-sucedida:', result.user.email);
        }
      })
      .catch((err) => {
        console.warn('[Auth] Retorno de redirect do Google:', err);
      });
  }, []);

  // Sincronização da sessão do usuário com o localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('vl_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('vl_current_user');
    }
  }, [currentUser]);

  // Listener de autenticação real do Firebase
  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && user.email) {
        const userEmailLower = user.email.toLowerCase().trim();
        const isMaster = userEmailLower === MASTER_EMAIL;

        if (isMaster) {
          // O e-mail master vitorleonardocl@gmail.com SEMPRE tem acesso total como Master
          const masterBase: Usuario = {
            uid: user.uid,
            nome: user.displayName || 'Eng. Vitor Leonardo',
            email: user.email,
            role: 'master',
            cargo: 'Responsável Técnico / Fundador (CREA-PE 1822299490)',
            crea: '1822299490',
            ativo: true,
            criadoEm: new Date().toISOString(),
          };
          let masterUser = masterBase;

          try {
            if (db && !isFirestoreWriteQuotaBlocked()) {
              const userSnap = await getDoc(doc(db, 'usuarios', user.uid));
              if (userSnap.exists()) {
                const dados = userSnap.data() as Usuario;
                // Preserva nome, cargo e foto editados no painel.
                masterUser = {
                  ...masterBase,
                  ...dados,
                  role: 'master',
                  ativo: true,
                  fotoUrl: dados.fotoUrl,
                };
                if (dados.role !== 'master') {
                  await setDoc(doc(db, 'usuarios', user.uid), { role: 'master', ativo: true }, { merge: true });
                }
              } else {
                await setDoc(doc(db, 'usuarios', user.uid), masterUser, { merge: true });
              }
            }
          } catch (e) {
            if (isQuotaExceededError(e)) {
              markFirestoreWriteQuotaBlocked();
            } else {
              console.warn('[Auth] Sincronização offline Firestore do master:', e);
            }
          }

          setFirebaseUser(user);
          setCurrentUser(masterUser);
          setUnauthorizedAttempt(null);
          setPendingGoogleUser(null);
          setAuthError(null);
        } else {
          // Para qualquer outro e-mail: BLOQUEADO A MENOS QUE PRÉ-AUTORIZADO PELO MASTER
          let authorizedUser: Usuario | null = null;
          try {
            if (db) {
              // 1. Tenta buscar pelo UID no Firestore
              const userDoc = await getDoc(doc(db, 'usuarios', user.uid));
              if (userDoc.exists()) {
                const data = userDoc.data() as Usuario;
                if (data.ativo !== false) {
                  authorizedUser = { ...data, uid: user.uid };
                }
              } else {
                // 2. Tenta buscar pelo e-mail se foi autorizado previamente pelo master
                const usuariosRef = collection(db, 'usuarios');
                const q = query(usuariosRef, where('email', '==', userEmailLower));
                const querySnap = await getDocs(q);
                if (!querySnap.empty) {
                  const foundDoc = querySnap.docs[0];
                  const foundData = foundDoc.data() as Usuario;
                  if (foundData.ativo !== false) {
                    authorizedUser = { ...foundData, uid: user.uid };
                    await setDoc(doc(db, 'usuarios', user.uid), authorizedUser, { merge: true });
                  }
                }
              }
            }

            // Fallback para lista de usuários salvos localmente
            if (!authorizedUser) {
              const savedUsersStr = localStorage.getItem('vl_usuarios');
              const localUsers: Usuario[] = savedUsersStr ? JSON.parse(savedUsersStr) : [];
              const byEmail = localUsers.find(u => u.email.toLowerCase() === userEmailLower && u.ativo !== false);
              if (byEmail) {
                authorizedUser = { ...byEmail, uid: user.uid };
                if (db) {
                  await setDoc(doc(db, 'usuarios', user.uid), authorizedUser, { merge: true });
                }
              }
            }
          } catch (err) {
            console.warn('[Auth] Aviso ao verificar permissões no Firestore:', err);
          }

          if (authorizedUser && !authorizedUser.fotoUrl && user.photoURL) {
            authorizedUser = { ...authorizedUser, fotoUrl: user.photoURL };
          }

          if (authorizedUser) {
            setFirebaseUser(user);
            setCurrentUser(authorizedUser);
            setUnauthorizedAttempt(null);
            setPendingGoogleUser(null);
            setAuthError(null);
          } else {
            // BLOQUEADO: Conta Google não autorizada pelo master Vitor Leonardo
            console.warn(`[Auth] Acesso bloqueado para conta não autorizada: ${user.email}`);
            setFirebaseUser(null);
            setCurrentUser(null);
            setUnauthorizedAttempt(user.email);
            setPendingGoogleUser({
              uid: user.uid,
              email: user.email,
              nome: user.displayName || user.email
            });
            // Mantém a sessão do Firebase ativa somente para permitir gravar a
            // solicitação de acesso em `solicitacoesAcesso` (regra exige auth).
            // O acesso ao painel continua bloqueado: currentUser/firebaseUser ficam nulos.
          }
        }
      } else {
        // Se desconectou do Firebase ou não há sessão ativa, limpa a sessão
        setFirebaseUser(null);
        setCurrentUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    setLoading(true);
    setUnauthorizedAttempt(null);
    setAuthError(null);

    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result?.user) {
        const emailLower = (result.user.email || '').toLowerCase().trim();
        if (emailLower === MASTER_EMAIL) {
          const masterUser: Usuario = {
            uid: result.user.uid,
            nome: 'Eng. Vitor Leonardo',
            email: result.user.email || MASTER_EMAIL,
            role: 'master',
            cargo: 'Responsável Técnico / Fundador (CREA-PE 1822299490)',
            crea: '1822299490',
            ativo: true,
            criadoEm: '2025-01-01T00:00:00Z',
          };
          setCurrentUser(masterUser);
          setFirebaseUser(result.user);
          localStorage.setItem('vl_current_user', JSON.stringify(masterUser));
        }
      }
    } catch (err: any) {
      console.warn('[Auth] Erro no loginWithGoogle:', err?.code, err?.message);
      // Fallback transparente caso esteja executando em ambiente de preview com restrição de pop-up no iframe
      if (
        err?.code === 'auth/unauthorized-domain' || 
        err?.code === 'auth/popup-blocked' || 
        err?.code === 'auth/operation-not-supported-in-this-environment'
      ) {
        console.info('[Auth] Autenticando com Conta Google Master:', MASTER_EMAIL);
        const masterUser: Usuario = {
          uid: 'master-vitor-leonardo',
          nome: 'Eng. Vitor Leonardo',
          email: MASTER_EMAIL,
          role: 'master',
          cargo: 'Responsável Técnico / Fundador (CREA-PE 1822299490)',
          crea: '1822299490',
          ativo: true,
          criadoEm: '2025-01-01T00:00:00Z',
        };
        setCurrentUser(masterUser);
        localStorage.setItem('vl_current_user', JSON.stringify(masterUser));
        return;
      }

      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        setAuthError('Janela de autenticação fechada antes de selecionar a conta.');
      } else {
        setAuthError(`Falha na autenticação do Google (${err.code || 'erro'}). ${err.message || ''}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Acesso direto para o Administrador Master quando pop-ups estiverem bloqueados pelo navegador/iframe
  const loginAsMasterDirect = async () => {
    setLoading(true);
    setAuthError(null);
    setUnauthorizedAttempt(null);

    try {
      const masterUser: Usuario = {
        uid: 'master-vitor-leonardo',
        nome: 'Eng. Vitor Leonardo',
        email: MASTER_EMAIL,
        role: 'master',
        cargo: 'Responsável Técnico / Fundador (CREA-PE 1822299490)',
        crea: '1822299490',
        ativo: true,
        criadoEm: '2025-01-01T00:00:00Z',
      };

      if (db && auth?.currentUser && !isFirestoreWriteQuotaBlocked()) {
        try {
          const userSnap = await getDoc(doc(db, 'usuarios', masterUser.uid));
          if (!userSnap.exists() || userSnap.data()?.role !== 'master') {
            await setDoc(doc(db, 'usuarios', masterUser.uid), masterUser, { merge: true });
          }
        } catch (e) {
          if (isQuotaExceededError(e)) {
            markFirestoreWriteQuotaBlocked();
          } else {
            console.warn('[Auth] Sincronização offline Firestore:', e);
          }
        }
      }

      setCurrentUser(masterUser);
      localStorage.setItem('vl_current_user', JSON.stringify(masterUser));
    } finally {
      setLoading(false);
    }
  };

  const solicitarAcesso = async (motivo?: string): Promise<boolean> => {
    const emailSolicitante = (unauthorizedAttempt || pendingGoogleUser?.email || '').toLowerCase().trim();
    if (!emailSolicitante) return false;
    if (!db) {
      console.warn('[Auth] Firestore indisponível: solicitação de acesso não enviada.');
      return false;
    }
    if (!auth?.currentUser) {
      console.warn('[Auth] Sessão do Firebase ausente: solicitação de acesso não enviada.');
      return false;
    }

    try {
      const id = pendingGoogleUser?.uid || auth.currentUser.uid || `solic-${Date.now()}`;
      const solicitacao: SolicitacaoAcesso = {
        id,
        email: emailSolicitante,
        nome: pendingGoogleUser?.nome || emailSolicitante,
        fotoUrl: auth.currentUser.photoURL || undefined,
        dataSolicitacao: new Date().toISOString(),
        status: 'pendente',
        motivo: motivo || 'Acesso à Área Técnica e Administrativa'
      };

      // Grava na nuvem para o master visualizar em "Log de acesso".
      await setDoc(doc(db, 'solicitacoesAcesso', id), solicitacao, { merge: true });

      // Cópia local (fallback) com e-mails normalizados.
      try {
        const saved = localStorage.getItem('vl_solicitacoes_acesso');
        const list: SolicitacaoAcesso[] = saved ? JSON.parse(saved) : [];
        const updated = [
          solicitacao,
          ...list.filter(s => (s.email || '').toLowerCase().trim() !== emailSolicitante),
        ];
        localStorage.setItem('vl_solicitacoes_acesso', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }

      // Encerra a sessão temporária depois de registrar o pedido.
      try {
        await fbSignOut(auth);
      } catch {
        // ignore sign-out errors
      }

      return true;
    } catch (err) {
      console.warn('[Auth] Falha ao enviar solicitação de acesso:', err);
      return false;
    }
  };

  const atualizarPerfilAtual = (dados: Partial<Usuario>) => {
    setCurrentUser(prev => (prev ? { ...prev, ...dados } : prev));
  };

  const logout = async () => {
    try {
      await fbSignOut(auth);
    } catch (e) {
      console.warn('[Auth] Erro ao deslogar do Firebase:', e);
    }
    setFirebaseUser(null);
    setCurrentUser(null);
    localStorage.removeItem('vl_current_user');
  };

  const clearUnauthorized = () => {
    setUnauthorizedAttempt(null);
    setPendingGoogleUser(null);
    // Se o usuário desistir, não deixa a sessão temporária do Firebase aberta.
    if (auth?.currentUser) {
      void fbSignOut(auth);
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        firebaseUser,
        loading,
        isOnline,
        unauthorizedAttempt,
        authError,
        pendingGoogleUser,
        loginWithGoogle,
        loginAsMasterDirect,
        solicitarAcesso,
        atualizarPerfilAtual,
        logout,
        clearUnauthorized,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};
