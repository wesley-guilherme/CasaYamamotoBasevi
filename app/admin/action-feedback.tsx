// Exibe o andamento e o resultado das ações do painel em uma região sempre visível.
"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./action-feedback.module.css";

// Mantém a confirmação na tela até o usuário fechá-la ou executar outra ação.
export default function ActionFeedback({ message, pending = false }: { message?: string | null; pending?: boolean }) {
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const id = useId();
  // Uma resposta nova substitui avisos de outros formulários para não sobrepor confirmações.
  useEffect(() => {
    const hidePrevious = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) setDismissed(true); };
    window.addEventListener("admin-action-feedback", hidePrevious);
    return () => window.removeEventListener("admin-action-feedback", hidePrevious);
  }, [id]);
  // Aguarda a montagem no navegador e reapresenta cada nova resposta ou operação.
  useEffect(() => {
    setReady(true); setDismissed(false);
    if (message || pending) window.dispatchEvent(new CustomEvent("admin-action-feedback", { detail: id }));
  }, [message, pending, id]);
  if (!ready || dismissed || !message && !pending) return null;
  // O portal evita que grades, formulários ou painéis fechados ocultem a mensagem.
  return createPortal(<aside className={styles.feedback} aria-label="Retorno da ação">
    <p role="status" aria-live="polite" aria-atomic="true">{pending ? "Processando ação… Aguarde a confirmação." : message}</p>
    {!pending && <button type="button" aria-label="Fechar mensagem" onClick={() => setDismissed(true)}>×</button>}
  </aside>, document.body);
}
