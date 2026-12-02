import { api } from "./authClient";

const API_URL = "/api/v1/clients";

const NotesService = {

  getNotesByClientId: (clientId, search = "") => {
    return api.get(`${API_URL}/${clientId}/notes`, {
      params: search ? { search } : {},
    });
  },

  createNote: (clientId, noteData) => {
    return api.post(
      `${API_URL}/${clientId}/notes`,
      noteData
    );
  },

  updateNote: (noteId, noteData) => {
    return api.put(
      `${API_URL}/notes/${noteId}`,
      noteData
    );
  },

  deleteNote: (noteId) => {
    return api.delete(
      `${API_URL}/notes/${noteId}`
    );
  },

};

export default NotesService;