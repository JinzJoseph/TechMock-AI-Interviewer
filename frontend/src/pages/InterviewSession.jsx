import React, { useEffect, useState, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";

import {
  getSessionById,
  submitAnswer,
  endSession,
} from "../features/session/sessionSlice";

import MonacoEditor from "@monaco-editor/react";
import { toast } from "react-toastify";

// Supported programming languages
const SUPPORTED_LANGUAGES = [
  { label: "JavaScript", value: "javascript" },
  { label: "TypeScript", value: "typescript" },
  { label: "Python", value: "python" },
  { label: "Java", value: "java" },
  { label: "C++", value: "cpp" },
  { label: "C#", value: "csharp" },
  { label: "Go", value: "go" },
  { label: "Swift", value: "swift" },
  { label: "Kotlin", value: "kotlin" },
  { label: "R Language", value: "r" },
  { label: "SQL", value: "sql" },
  { label: "HTML", value: "html" },
  { label: "CSS", value: "css" },
  { label: "Solidity", value: "solidity" },
  { label: "Shell", value: "shell" },
  { label: "YAML", value: "yaml" },
  { label: "Markdown", value: "markdown" },
  { label: "Plain Text", value: "plaintext" },
];

// Default language based on job role
const ROLE_LANGUAGE_MAP = {
  "MERN Stack Developer": "javascript",
  "MEAN Stack Developer": "typescript",
  "Full Stack Python": "python",
  "Full Stack Java": "java",
  "Frontend Developer": "javascript",
  "Backend Developer": "javascript",
  "Data Scientist": "python",
  "Data Analyst": "python",
  "Machine Learning Engineer": "python",
  "DevOps Engineer": "shell",
  "Cloud Engineer (AWS/Azure/GCP)": "yaml",
  "Cybersecurity Engineer": "python",
  "Blockchain Developer": "solidity",
  "Mobile Developer (iOS/Android)": "swift",
  "Game Developer": "csharp",
  "QA Automation Engineer": "python",
  "UI/UX Designer": "css",
  "Product Manager": "markdown",
};

function InterviewSession() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state
  const { activeSession, isLoading, message } = useSelector(
    (state) => state.sessions,
  );

  // Local states
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [submittedLocal, setSubmittedLocal] = useState({});
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);

  // References
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // Load saved code drafts
  const [drafts, setDrafts] = useState(() => {
    try {
      const saved = localStorage.getItem(`drafts_${sessionId}`);
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error("Draft loading error:", error);
      return {};
    }
  });

  // Validate questions
  const questions = Array.isArray(activeSession?.questions)
    ? activeSession.questions
    : [];

  const currentQuestion = questions[currentQuestionIndex] || null;
  const currentDraft = drafts[currentQuestionIndex] || {};

  // Question status
  const isReduxSubmitted = currentQuestion?.isSubmitted === true;
  const isLocallySubmitted = submittedLocal[currentQuestionIndex] === true;

  const isQuestionLocked = isReduxSubmitted || isLocallySubmitted;

  const isProcessing = isQuestionLocked && !currentQuestion?.isEvaluated;

  // ------------------------------------------------
  // LOAD SESSION
  // ------------------------------------------------

  useEffect(() => {
    if (sessionId) {
      dispatch(getSessionById(sessionId));
    }
  }, [dispatch, sessionId]);

  // Reset local state when session changes
  useEffect(() => {
    setCurrentQuestionIndex(0);
    setSubmittedLocal({});
    setDrafts({});
    setRecordingTime(0);
    setSelectedLanguage("javascript");

    try {
      const saved = localStorage.getItem(`drafts_${sessionId}`);
      setDrafts(saved ? JSON.parse(saved) : {});
    } catch (error) {
      console.error("Draft loading error:", error);
    }
  }, [sessionId]);

  // Set default language according to job role
  useEffect(() => {
    if (activeSession?.role) {
      setSelectedLanguage(ROLE_LANGUAGE_MAP[activeSession.role] || "plaintext");
    }
  }, [activeSession?.role]);

  // Keep question index within valid range
  useEffect(() => {
    if (questions.length > 0 && currentQuestionIndex >= questions.length) {
      setCurrentQuestionIndex(questions.length - 1);
    }
  }, [questions.length, currentQuestionIndex]);

  // Save code drafts (do not serialize audio Blob)
  useEffect(() => {
    if (!sessionId) return;

    try {
      const codeDrafts = {};

      Object.entries(drafts).forEach(([index, draft]) => {
        codeDrafts[index] = {
          code: draft?.code || "",
        };
      });

      localStorage.setItem(`drafts_${sessionId}`, JSON.stringify(codeDrafts));
    } catch (error) {
      console.error("Draft saving error:", error);
    }
  }, [drafts, sessionId]);

  // ------------------------------------------------
  // CLEANUP
  // ------------------------------------------------

  useEffect(() => {
    return () => {
      clearInterval(timerIntervalRef.current);

      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // ------------------------------------------------
  // NAVIGATION
  // ------------------------------------------------

  const handleNavigation = (index) => {
    if (index < 0 || index >= questions.length) return;

    if (isRecording) {
      stopRecording();
    }

    setCurrentQuestionIndex(index);
    setRecordingTime(0);
  };

  // ------------------------------------------------
  // UPDATE CODE DRAFT
  // ------------------------------------------------

  const updateDraftCode = (newCode) => {
    if (isQuestionLocked) return;

    setDrafts((prev) => ({
      ...prev,
      [currentQuestionIndex]: {
        ...prev[currentQuestionIndex],
        code: newCode || "",
      },
    }));
  };

  // ------------------------------------------------
  // AUDIO RECORDING
  // ------------------------------------------------

  // const startRecording = async () => {
  //   if (isQuestionLocked || isRecording) return;

  //   try {
  //     if (!navigator.mediaDevices?.getUserMedia) {
  //       toast.error("Microphone recording is not supported.");
  //       return;
  //     }

  //     if (typeof MediaRecorder === "undefined") {
  //       toast.error("Audio recording is not supported by this browser.");
  //       return;
  //     }

  //     const stream = await navigator.mediaDevices.getUserMedia({
  //       audio: true,
  //     });

  //     streamRef.current = stream;
  //     audioChunksRef.current = [];

  //     const recorder = new MediaRecorder(stream);

  //     mediaRecorderRef.current = recorder;

  //     recorder.ondataavailable = (event) => {
  //       if (event.data && event.data.size > 0) {
  //         audioChunksRef.current.push(event.data);
  //       }
  //     };

  //     recorder.start(1000);

  //     setIsRecording(true);
  //     setRecordingTime(0);

  //     timerIntervalRef.current = setInterval(() => {
  //       setRecordingTime((prev) => prev + 1);
  //     }, 1000);

  //   } catch (error) {
  //     console.error("Microphone error:", error);
  //     toast.error("Microphone access denied or unavailable.");
  //   }
  // };

  const startRecording = async () => {
    if (isQuestionLocked || isRecording) return;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error("Microphone recording is not supported.");
        return;
      }

      if (typeof MediaRecorder === "undefined") {
        toast.error("Audio recording is not supported.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        console.error("Recorder error:", event.error);
        toast.error("Audio recording failed.");
      };

      recorder.start(1000);

      setIsRecording(true);
      setRecordingTime(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Microphone error:", error);
      toast.error("Microphone access denied or unavailable.");
    }
  };

  // Stop recording and return the completed audio Blob
  // const stopRecording = () => {
  //   return new Promise((resolve) => {
  //     const recorder = mediaRecorderRef.current;

  //     if (!recorder || recorder.state === "inactive") {
  //       resolve(null);
  //       return;
  //     }

  //     const recordingQuestionIndex = currentQuestionIndex;

  //     recorder.addEventListener(
  //       "stop",
  //       () => {
  //         const mimeType = recorder.mimeType || "audio/webm";

  //         const blob = new Blob(audioChunksRef.current, {
  //           type: mimeType,
  //         });

  //         if (blob.size > 0) {
  //           setDrafts((prev) => ({
  //             ...prev,
  //             [recordingQuestionIndex]: {
  //               ...prev[recordingQuestionIndex],
  //               audioBlob: blob,
  //             },
  //           }));
  //         }

  //         streamRef.current?.getTracks().forEach((track) => {
  //           track.stop();
  //         });

  //         streamRef.current = null;

  //         clearInterval(timerIntervalRef.current);

  //         setIsRecording(false);
  //         setRecordingTime(0);

  //         resolve(blob.size > 0 ? blob : null);
  //       },
  //       { once: true }
  //     );

  //     recorder.stop();

  //     clearInterval(timerIntervalRef.current);
  //   });
  // };

  const stopRecording = () => {
    return new Promise((resolve, reject) => {
      const recorder = mediaRecorderRef.current;

      if (!recorder || recorder.state === "inactive") {
        resolve(null);
        return;
      }

      const recordingQuestionIndex = currentQuestionIndex;

      recorder.addEventListener(
        "stop",
        () => {
          try {
            const blob = new Blob(audioChunksRef.current, {
              type: recorder.mimeType || "audio/webm",
            });

            console.log("Recording completed:", {
              size: blob.size,
              type: blob.type,
            });

            if (blob.size > 0) {
              setDrafts((prev) => ({
                ...prev,
                [recordingQuestionIndex]: {
                  ...prev[recordingQuestionIndex],
                  audioBlob: blob,
                },
              }));
            }

            audioChunksRef.current = [];

            streamRef.current?.getTracks().forEach((track) => {
              track.stop();
            });

            streamRef.current = null;
            mediaRecorderRef.current = null;

            clearInterval(timerIntervalRef.current);

            setIsRecording(false);
            setRecordingTime(0);

            resolve(blob.size > 0 ? blob : null);
          } catch (error) {
            reject(error);
          }
        },
        { once: true },
      );

      recorder.stop();

      clearInterval(timerIntervalRef.current);
    });
  };
  // ------------------------------------------------
  // SUBMIT ANSWER
  // ------------------------------------------------

  const handleSubmitAnswer = async () => {
    if (isQuestionLocked || isSubmitting || !currentQuestion) {
      return;
    }

    const questionIndex = currentQuestionIndex;

    const draft = drafts[questionIndex] || {};
    const code = draft.code || "";

    let audio = null;

    if (isRecording) {
      audio = await stopRecording();
    } else {
      audio = draft.audioBlob || null;
    }

    console.log("Audio ready for submission:", {
      exists: !!audio,
      size: audio?.size,
      type: audio?.type,
    });

    if (!code.trim() && !audio) {
      toast.warning("Please provide code or an audio answer.");
      return;
    }

    setIsSubmitting(true);

    setSubmittedLocal((prev) => ({
      ...prev,
      [questionIndex]: true,
    }));
    console.log("Current question:", currentQuestionIndex);
    console.log("Draft data:", drafts[questionIndex]);
    console.log("Audio Blob:", audio);

    console.log("Audio details:", {
      exists: !!audio,
      isBlob: audio instanceof Blob,
      size: audio?.size,
      type: audio?.type,
    });

    try {
      const formData = new FormData();

      formData.append("questionIndex", questionIndex);

      if (code.trim()) {
        formData.append("code", code);
      }
      console.log(audio);

      if (audio) {
        formData.append("audioFile", audio, "answer.webm");
      }
      console.log("FormData contents:");

      for (const [key, value] of formData.entries()) {
        console.log(
          key,
          value instanceof Blob
            ? {
                name: value.name,
                size: value.size,
                type: value.type,
              }
            : value,
        );
      }

      console.log("form data"+formData)
      await dispatch(
        submitAnswer({
          sessionId,
          answerData: formData,
        }),
      ).unwrap();

      toast.success("Answer submitted successfully!");
    } catch (error) {
      console.error("Answer submission error:", error);

      setSubmittedLocal((prev) => ({
        ...prev,
        [questionIndex]: false,
      }));

      toast.error(
        typeof error === "string"
          ? error
          : "Submission failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ------------------------------------------------
  // FINISH INTERVIEW
  // ------------------------------------------------

  // const handleFinishInterview = async () => {
  //   if (isFinishing || isSubmitting) return;

  //   if (
  //     !window.confirm(
  //       "Are you sure you want to finish this interview?"
  //     )
  //   ) {
  //     return;
  //   }

  //   if (isRecording) {
  //     await stopRecording();
  //   }

  //   setIsFinishing(true);
  //   console.log(sessionId)

  //   try {
  //     await dispatch(endSession(sessionId)).unwrap();

  //     localStorage.removeItem(`drafts_${sessionId}`);

  //     toast.success("Interview completed successfully.");

  //     navigate(`/review/${sessionId}`);

  //   } catch (error) {
  //     console.error("Finish interview error:", error);
  //     console.log(error.message)

  //     toast.error(
  //       typeof error === "string"
  //         ? error
  //         : "Could not finish the interview. AI may still be processing."
  //     );

  //   } finally {
  //     setIsFinishing(false);
  //   }
  // };
  const handleFinishInterview = async () => {
    if (isFinishing || isSubmitting) return;

    const confirmed = window.confirm(
      "Are you sure you want to finish this interview?",
    );

    if (!confirmed) return;

    try {
      setIsFinishing(true);

      // Stop recording before finishing
      if (isRecording) {
        await stopRecording();
      }

      // Validate session ID
      if (!sessionId) {
        throw new Error("Interview session ID is missing.");
      }

      console.log("Finishing interview:", sessionId);

      // Call backend API
      const result = await dispatch(endSession(sessionId)).unwrap();

      console.log("End session response:", result);

      // Remove saved drafts
      localStorage.removeItem(`drafts_${sessionId}`);

      toast.success("Interview completed successfully.");

      // Navigate to review page
      navigate(`/review/${sessionId}`);
    } catch (error) {
      console.error("Finish interview error:", error);

      const errorMessage =
        typeof error === "string"
          ? error
          : error?.message ||
            error?.response?.data?.message ||
            "Could not finish the interview.";

      toast.error(errorMessage);
    } finally {
      setIsFinishing(false);
    }
  };

  // ------------------------------------------------
  // LOADING STATE
  // ------------------------------------------------

  if (!activeSession && isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading your interview...
          </p>
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // SESSION NOT FOUND
  // ------------------------------------------------

  if (!activeSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-800">
            Interview session not found
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {message || "Unable to load your interview session."}
          </p>

          <button
            onClick={() => navigate("/")}
            className="mt-6 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // NO QUESTIONS
  // ------------------------------------------------

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-800">
            No interview questions found
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Your interview session does not contain any questions.
          </p>

          <button
            onClick={() => navigate("/")}
            className="mt-6 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // MAIN INTERVIEW UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* HEADER */}

        <div className="mb-6 flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-teal-600" />

              <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Live Interview Session
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {activeSession.role || "Interview Session"}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Answer each question and submit it for AI evaluation.
            </p>

            {/* QUESTION PROGRESS */}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                {questions.map((q, i) => (
                  <button
                    key={q._id || i}
                    type="button"
                    title={`Question ${i + 1}`}
                    onClick={() => handleNavigation(i)}
                    className={`h-3 w-3 rounded-full transition-all ${
                      i === currentQuestionIndex
                        ? "scale-125 bg-teal-600 ring-4 ring-teal-100"
                        : q.isEvaluated
                          ? "bg-emerald-500"
                          : q.isSubmitted || submittedLocal[i]
                            ? "bg-amber-400"
                            : "bg-slate-300 hover:bg-teal-400"
                    }`}
                  />
                ))}
              </div>

              <span className="text-xs font-medium text-slate-500">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
            </div>
          </div>

          <button
            onClick={handleFinishInterview}
            disabled={isLoading || isFinishing || isSubmitting}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isFinishing ? "Finalizing..." : "Finish Interview"}
          </button>
        </div>

        {/* QUESTION CARD */}

        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-md bg-teal-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
              Question {currentQuestionIndex + 1}
            </span>

            {currentQuestion?.isEvaluated && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Evaluated
              </span>
            )}
          </div>

          <h2 className="text-lg font-semibold leading-relaxed text-slate-800 sm:text-xl">
            {currentQuestion?.questionText || "Question is being prepared..."}
          </h2>
        </div>

        {/* ANSWER PANELS */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* AUDIO ANSWER */}

          <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 w-full">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.8"
                      d="M12 18.5a6.5 6.5 0 006.5-6.5V9a6.5 6.5 0 00-13 0v3a6.5 6.5 0 006.5 6.5zM12 18.5V22m-4 0h8"
                    />
                  </svg>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">Verbal Answer</h3>

                  <p className="text-xs text-slate-500">
                    Record your spoken response
                  </p>
                </div>
              </div>
            </div>

            {!isRecording && !currentDraft.audioBlob ? (
              <>
                <button
                  onClick={startRecording}
                  disabled={isQuestionLocked || isSubmitting}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-600 text-white shadow-lg shadow-teal-100 transition hover:scale-105 hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                >
                  <svg
                    className="h-8 w-8"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.93V21h2v-3.07A7 7 0 0019 11h-2z" />
                  </svg>
                </button>

                <p className="mt-4 text-sm font-medium text-slate-600">
                  Start recording your answer
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Allow microphone access when prompted.
                </p>
              </>
            ) : isRecording ? (
              <div className="text-center">
                <button
                  onClick={stopRecording}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-100 transition hover:scale-105 hover:bg-red-600"
                >
                  <svg
                    className="h-7 w-7"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  </svg>
                </button>

                <p className="mt-4 text-sm font-semibold text-red-600">
                  Recording in progress
                </p>

                <p className="mt-1 font-mono text-lg font-bold text-slate-800">
                  {recordingTime}s
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  Click the button to stop recording.
                </p>
              </div>
            ) : (
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <svg
                    className="h-8 w-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>

                <p className="mt-4 font-semibold text-emerald-700">
                  Audio captured successfully
                </p>

                {!isQuestionLocked && (
                  <button
                    onClick={() =>
                      setDrafts((prev) => ({
                        ...prev,
                        [currentQuestionIndex]: {
                          ...prev[currentQuestionIndex],
                          audioBlob: null,
                        },
                      }))
                    }
                    className="mt-3 text-xs font-semibold text-slate-500 underline transition hover:text-red-600"
                  >
                    Delete and re-record
                  </button>
                )}
              </div>
            )}
          </div>

          {/* CODE EDITOR */}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Code Editor</h3>

                <p className="mt-1 text-xs text-slate-500">
                  Write your technical solution below.
                </p>
              </div>

              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                disabled={isQuestionLocked}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100 disabled:text-slate-400"
              >
                {SUPPORTED_LANGUAGES.map((language) => (
                  <option key={language.value} value={language.value}>
                    {language.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="h-[350px] sm:h-[400px]">
              <MonacoEditor
                height="100%"
                language={selectedLanguage}
                theme="vs-dark"
                value={currentDraft.code || ""}
                onChange={updateDraftCode}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  scrollBeyondLastLine: false,
                  readOnly: isQuestionLocked,
                  domReadOnly: isQuestionLocked,
                  automaticLayout: true,
                  padding: { top: 16 },
                }}
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
              <span className="text-xs text-slate-500">
                {selectedLanguage.toUpperCase()}
              </span>

              <span className="text-xs text-slate-400">
                {isQuestionLocked ? "Read only" : "Editing enabled"}
              </span>
            </div>
          </div>
        </div>

        {/* AI FEEDBACK */}

        {currentQuestion?.isEvaluated && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                    d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"
                  />
                </svg>
              </div>

              <div>
                <h3 className="font-bold text-slate-900">AI Feedback</h3>

                <p className="text-xs text-slate-500">
                  Evaluation of your answer
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600">
              {currentQuestion.aiFeedback || "No feedback available."}
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2">
              <span className="text-xs font-semibold text-emerald-700">
                Technical Score
              </span>

              <span className="text-lg font-bold text-emerald-700">
                {currentQuestion.technicalScore ?? 0}/100
              </span>
            </div>
          </div>
        )}
      </div>

      {/* FIXED BOTTOM NAVIGATION */}

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_15px_rgba(15,23,42,0.04)] backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          {/* PREVIOUS */}

          <button
            onClick={() => handleNavigation(currentQuestionIndex - 1)}
            disabled={currentQuestionIndex === 0 || isSubmitting}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-30 sm:px-5"
          >
            <span className="hidden sm:inline">← Previous Question</span>

            <span className="sm:hidden">← Previous</span>
          </button>

          {/* SUBMIT ANSWER */}

          <div className="flex flex-col items-center">
            {isProcessing && (
              <div className="mb-2 flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-teal-600" />

                {message || "AI is analyzing your answer..."}
              </div>
            )}

            <button
              onClick={handleSubmitAnswer}
              disabled={
                isQuestionLocked ||
                isSubmitting ||
                isFinishing ||
                !currentQuestion
              }
              className={`rounded-lg px-5 py-3 text-xs font-bold text-white shadow-sm transition sm:px-8 sm:text-sm ${
                isQuestionLocked
                  ? currentQuestion?.isEvaluated
                    ? "bg-emerald-600"
                    : "cursor-not-allowed bg-slate-400"
                  : "bg-teal-600 hover:bg-teal-700 active:scale-95"
              }`}
            >
              {isSubmitting
                ? "Submitting..."
                : isProcessing
                  ? "Analyzing..."
                  : currentQuestion?.isEvaluated
                    ? "Answer Evaluated"
                    : isQuestionLocked
                      ? "Submitted"
                      : "Submit Answer"}
            </button>
          </div>

          {/* NEXT */}

          <button
            onClick={() => handleNavigation(currentQuestionIndex + 1)}
            disabled={
              currentQuestionIndex >= questions.length - 1 || isSubmitting
            }
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-30 sm:px-5"
          >
            <span className="hidden sm:inline">Next Question →</span>

            <span className="sm:hidden">Next →</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default InterviewSession;
