import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
const API_URL = `${import.meta.env.VITE_API_URL}/session`;

const api = axios.create({
  baseURL: API_URL
 
});

api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem("user"));
    console.log("User exists:", !!user);
  console.log("Token exists:", !!user?.token);
  if (user && user.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

const initialState = {
  sessions: [],
  activeSession: null,
  isGenerating: false,
  isError: false,
  isLoading: false,
  message: "",
};

export const getSessions = createAsyncThunk(
  "sessions/getSessions",
  async (_, thunkAPI) => {
    try {
      const response = await api.get("/");
      console.log(response)
      return response.data;
    } catch (error) {
      const message =
        (error.response &&
          error.response.data &&
          error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  },
);

export const createSession = createAsyncThunk(
  "sessions/createSession",
  async (sessionData, thunkAPI) => {
    try {
      console.log(sessionData)
      const response = await api.post("/", sessionData);
      console.log(response)
      return response.data;
    } catch (error) {
      const message =
        (error.response &&
          error.response.data &&
          error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  },
);

export const getSessionById = createAsyncThunk(
  "sessions/getSessionById",
  async (sessionId, thunkAPI) => {
    try {
      const response = await api.get(`/${sessionId}`);
      return response.data;
    } catch (error) {
      const message =
        (error.response &&
          error.response.data &&
          error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  },
);

export const deleteSession = createAsyncThunk(
  "sessions/deleteSession",
  async (sessionId, thunkAPI) => {
    try {
      const response = await api.delete(`/${sessionId}`);
      return response.data;
    } catch (error) {
      const message =
        (error.response &&
          error.response.data &&
          error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  },
);

export const submitAnswer = createAsyncThunk(
  "sessions/submitAnswer",
  async ({ sessionId, answerData }, thunkAPI) => {
         console.log("Sending FormData:", [...answerData.entries()]);

    try {
      const response = await api.post(
        `/${sessionId}/submit-answer`,
        answerData,
      );
      return response.data;
    } catch (error) {
      const message =
        (error.response &&
          error.response.data &&
          error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  },
);

export const endSession = createAsyncThunk(
  "sessions/endSession",
  async (sessionId, thunkAPI) => {
    try {
      const response = await api.post(`/${sessionId}/end`);
      return response.data;
    } catch (error) {
      const message =
        (error.response &&
          error.response.data &&
          error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  },
);

export const sessionSlice = createSlice({
  name: "sessions",
  initialState,
  reducers: {
    reset: (state) => {
      state.isError = false;
      state.isLoading = false;
      state.message = "";
      state.isGenerating = false;
    },
    socketUpdateSession: (state, action) => {
      const { sessionId, status, message, session } = action.payload;
      state.message = message;
      if (
        !session &&
        state.activeSession &&
        state.activeSession._id === sessionId
      ) {
        const qMatch = message.match(/Q(\d+)/);
        if (qMatch) {
          const qIdx = ParseInt(qMatch[1], 10) - 1;
          if (status.include("AI")) {
            state.activeSession.questions[qIdx].isSubmitted = true;
          }
        }
      }
      if (session) {
        if (state.activeSession && state.activeSession._id === sessionId) {
          state.activeSession = session;
        }
        const index = state.sessions.findIndex((s) => s._id === sessionId);
        if (index !== -1) {
          state.sessions[index] = session;
        } else if (
          status == "QUESTION_READY" ||
          status === "SESSION_COMPLETED"
        ) {
          state.sessions.unshift(session);
        }
      }
    },
    setActiveSession: (state, action) => {
      state.activeSession = action.payload;
    },
  },
  extraReducers: (builder) => {
  builder

    // GET ALL SESSIONS
    .addCase(getSessions.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
    })
    .addCase(getSessions.fulfilled, (state, action) => {
      state.isLoading = false;
      state.sessions = action.payload;
    })
    .addCase(getSessions.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.message = action.payload;
    })

    // CREATE SESSION
    .addCase(createSession.pending, (state) => {
      state.isLoading = true;
      state.isGenerating = true;
      state.isError = false;
      state.activeSession = null;
    })
    .addCase(createSession.fulfilled, (state, action) => {
      state.isLoading = false;
      // Generation may continue through Socket.IO.
      // Keep isGenerating true until the session is ready.
    })
    .addCase(createSession.rejected, (state, action) => {
      state.isLoading = false;
      state.isGenerating = false;
      state.isError = true;
      state.message = action.payload;
    })

    // GET SESSION BY ID
    .addCase(getSessionById.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
    })
    .addCase(getSessionById.fulfilled, (state, action) => {
      state.isLoading = false;
      state.activeSession = action.payload;
    })
    .addCase(getSessionById.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.message = action.payload;
    })

    // DELETE SESSION
    .addCase(deleteSession.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
    })
    .addCase(deleteSession.fulfilled, (state, action) => {
      state.isLoading = false;
      state.sessions = state.sessions.filter(
        (s) => s._id !== action.meta.arg
      );
    })
    .addCase(deleteSession.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.message = action.payload;
    })

    // SUBMIT ANSWER
    .addCase(submitAnswer.fulfilled, (state, action) => {
      if (action.payload && Array.isArray(action.payload.questions)) {
        state.activeSession = action.payload;
      }
    })
    .addCase(submitAnswer.rejected, (state, action) => {
      state.isError = true;
      state.message = action.payload;
    })

    // END SESSION
    .addCase(endSession.pending, (state) => {
      state.isLoading = true;
    })
    .addCase(endSession.fulfilled, (state, action) => {
      state.isLoading = false;
      state.activeSession = action.payload;

      const index = state.sessions.findIndex(
        (s) => s._id === action.payload._id
      );

      if (index !== -1) {
        state.sessions[index] = action.payload;
      }
    })
    .addCase(endSession.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.message = action.payload;
    });
},
});
export const { reset, socketUpdateSession, setActiveSession } = sessionSlice.actions;
export default sessionSlice.reducer;