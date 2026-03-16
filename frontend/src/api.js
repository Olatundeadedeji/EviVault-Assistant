const API_BASE = "http://localhost:8000";

/**
 * Retrieve the JWT token from local storage.
 *
 * @returns {string|null} The stored token, or null if not authenticated.
 */
function getToken() {
  return localStorage.getItem("token");
}

/**
 * Build an Authorization header object with the stored JWT token.
 *
 * @returns {Object} An object with the Authorization header, or empty if no token.
 */
function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Register a new user account.
 *
 * @param {string} email - The user's email address.
 * @param {string} name - The user's display name.
 * @param {string} password - The user's password.
 * @returns {Promise<Object>} The token response with access_token and user.
 * @throws {Error} If the registration request fails.
 */
export async function register(email, name, password) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, name, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Registration failed");
  }
  return res.json();
}

/**
 * Authenticate a user and retrieve a JWT token.
 *
 * @param {string} email - The user's email address.
 * @param {string} password - The user's password.
 * @returns {Promise<Object>} The token response with access_token and user.
 * @throws {Error} If the login credentials are invalid.
 */
export async function login(email, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Login failed");
  }
  return res.json();
}

/**
 * Fetch the currently authenticated user's profile.
 *
 * @returns {Promise<Object>} The user profile data.
 * @throws {Error} If the user is not authenticated.
 */
export async function getMe() {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Not authenticated");
  return res.json();
}

/**
 * Upload a document file for ingestion into the RAG pipeline.
 *
 * @param {File} file - The file to upload (PDF, TXT, MD, or DOCX).
 * @returns {Promise<Object>} The created document metadata.
 * @throws {Error} If the upload fails or file type is unsupported.
 */
export async function uploadDocument(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/documents/upload`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Upload failed");
  }
  return res.json();
}

/**
 * Fetch all documents owned by the authenticated user.
 *
 * @returns {Promise<Object[]>} An array of document metadata objects.
 * @throws {Error} If the request fails.
 */
export async function listDocuments() {
  const res = await fetch(`${API_BASE}/api/documents/`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to load documents");
  return res.json();
}

/**
 * Delete a document and its associated vectors.
 *
 * @param {string} docId - The UUID of the document to delete.
 * @throws {Error} If the deletion fails.
 */
export async function deleteDocument(docId) {
  const res = await fetch(`${API_BASE}/api/documents/${docId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to delete document");
}

/**
 * Fetch all users with query counts (admin only).
 *
 * @returns {Promise<Object[]>} An array of user objects with query_count.
 * @throws {Error} If the request fails or user lacks admin access.
 */
export async function listUsers() {
  const res = await fetch(`${API_BASE}/api/users/`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to load users");
  return res.json();
}

/**
 * Create a new user account (admin only).
 *
 * @param {Object} data - User data with email, name, password, and role.
 * @returns {Promise<Object>} The created user object.
 * @throws {Error} If creation fails or email is already registered.
 */
export async function createUser(data) {
  const res = await fetch(`${API_BASE}/api/users/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to create user");
  }
  return res.json();
}

/**
 * Update an existing user's details (admin only).
 *
 * @param {string} userId - The UUID of the user to update.
 * @param {Object} data - Fields to update (name, email, role, password).
 * @returns {Promise<Object>} The updated user object.
 * @throws {Error} If the update fails.
 */
export async function updateUser(userId, data) {
  const res = await fetch(`${API_BASE}/api/users/${userId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to update user");
  }
  return res.json();
}

/**
 * Delete a user account (admin only).
 *
 * @param {string} userId - The UUID of the user to delete.
 * @throws {Error} If the deletion fails.
 */
export async function deleteUser(userId) {
  const res = await fetch(`${API_BASE}/api/users/${userId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to delete user");
  }
}

/**
 * Send a natural-language question to the RAG pipeline.
 *
 * @param {string} question - The user's question about their documents.
 * @returns {Promise<Object>} The answer response with answer, citations,
 *   grounded flag, and confidence level.
 * @throws {Error} If the query fails.
 */
export async function askQuestion(question) {
  const res = await fetch(`${API_BASE}/api/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ question }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Query failed");
  }
  return res.json();
}
