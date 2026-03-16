import { useState, useEffect, useRef } from "react";
import { listDocuments, uploadDocument, deleteDocument } from "../api";

/**
 * Document library page for uploading, listing, and deleting documents.
 *
 * Supports PDF, TXT, MD, and DOCX file uploads. Displays document cards
 * with title, filename, chunk count, and processing status.
 */
export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef();

  useEffect(() => {
    loadDocs();
  }, []);

  /** Fetch the user's documents from the API and update state. */
  async function loadDocs() {
    try {
      const data = await listDocuments();
      setDocs(data);
    } catch (err) {
      setError(err.message);
    }
  }

  /** Upload the selected file and refresh the document list. */
  async function handleUpload() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      await uploadDocument(file);
      fileRef.current.value = "";
      await loadDocs();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  /**
   * Delete a document after user confirmation and refresh the list.
   *
   * @param {string} docId - The UUID of the document to delete.
   */
  async function handleDelete(docId) {
    if (!confirm("Delete this document?")) return;
    try {
      await deleteDocument(docId);
      await loadDocs();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="docs-header">
        <h2>Document Library</h2>
        <div className="upload-area">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.md,.docx"
          />
          <button className="btn" onClick={handleUpload} disabled={uploading} style={{ width: "auto" }}>
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {docs.length === 0 ? (
        <div className="empty-state">
          <p>No documents yet. Upload PDF, TXT, MD, or DOCX files to get started.</p>
        </div>
      ) : (
        <div className="doc-list">
          {docs.map((doc) => (
            <div key={doc.id} className="doc-card">
              <div className="doc-info">
                <h3>{doc.title}</h3>
                <div className="doc-meta">
                  {doc.filename} &middot; {doc.chunk_count} chunks &middot;{" "}
                  <span className={`doc-status ${doc.status}`}>{doc.status}</span>
                </div>
              </div>
              <button className="btn-danger" onClick={() => handleDelete(doc.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
