
import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  createSession,
  getSessions,
  reset,
  deleteSession,
} from "../features/session/sessionSlice";
import { toast } from "react-toastify";
import SessionCard from "../components/SessionCard";

const ROLES = [
  "MERN Stack Developer",
  "MEAN Stack Developer",
  "Full Stack Python",
  "Full Stack Java",
  "Frontend Developer",
  "Backend Developer",
  "Data Scientist",
  "Data Analyst",
  "Machine Learning Engineer",
  "DevOps Engineer",
  "Cloud Engineer (AWS/Azure/GCP)",
  "Cybersecurity Engineer",
  "Blockchain Developer",
  "Mobile Developer (iOS/Android)",
  "Game Developer",
  "UI/UX Designer",
  "QA Automation Engineer",
  "Product Manager",
];

const LEVELS = ["Junior", "Mid-Level", "Senior"];

const TYPES = [
  { label: "Oral only", value: "oral-only" },
  { label: "Coding Mix", value: "coding-mix" },
];

const COUNTS = [5, 10, 15];

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user } = useSelector((state) => state.auth);

  const {
    sessions,
    isLoading,
    isGenerating,
    isError,
    message,
  } = useSelector((state) => state.sessions);

  const [formData, setFormData] = useState({
    role: user?.preferredRole || ROLES[0],
    level: LEVELS[0],
    interviewType: TYPES[1].value,
    count: COUNTS[0],
  });

  // Fetch interview sessions
  useEffect(() => {
    dispatch(getSessions());
  }, [dispatch]);

  // Handle Redux errors
  useEffect(() => {
    if (isError && message) {
      toast.error(message);
      dispatch(reset());
    }
  }, [isError, message, dispatch]);

  // Handle form changes
  const onChange = (e) => {
    const { name, value } = e.target;

    setFormData((prevState) => ({
      ...prevState,
      [name]: name === "count" ? Number(value) : value,
    }));
  };

  // Create interview session
  const onSubmit = (e) => {
    e.preventDefault();
    dispatch(createSession(formData));
  };

  // Open interview or review page
  const viewSession = (session) => {
    if (session.status === "completed") {
      navigate(`/review/${session._id}`);
    } else if (session.status === "in-progress") {
      navigate(`/interview/${session._id}`);
    } else {
      toast.info("Session not ready yet");
    }
  };

  // Delete interview session
  const handleDelete = async (e, sessionId) => {
    e.stopPropagation();

    if (window.confirm("Are you sure you want to delete this session?")) {
      try {
        await dispatch(deleteSession(sessionId)).unwrap();
        toast.success("Session deleted successfully");
      } catch (error) {
        toast.error(error || "Unable to delete session");
      }
    }
  };

  // Reusable input styling
  const selectClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Welcome Section */}
        <div className="mb-8 flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">

          <div>
            <p className="mb-2 text-sm font-medium text-teal-600">
              AI INTERVIEW PLATFORM
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome,{" "}
              <span className="text-teal-600">
                {user?.name?.split(" ")[0] || "User"}
              </span>
            </h1>

            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Prepare, practice and improve your interview skills.
            </p>
          </div>

          {/* Total Sessions */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 17v-2m3 2v-4m3 4v-6M4 19h16M5 5h14a1 1 0 011 1v12H4V6a1 1 0 011-1z"
                />
              </svg>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Sessions
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {sessions.length}
              </p>
            </div>
          </div>
        </div>

        {/* Create Interview Card */}
        <div className="mb-10 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          {/* Card Header */}
          <div className="border-b border-slate-200 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create New Interview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Customize your interview based on your career goals.
                </p>
              </div>
            </div>
          </div>

          {/* Interview Form */}
          <form onSubmit={onSubmit} className="p-5 sm:p-7">

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

              {/* Role */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Job Role
                </label>

                <select
                  name="role"
                  value={formData.role}
                  onChange={onChange}
                  className={selectClass}
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {/* Level */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Experience Level
                </label>

                <select
                  name="level"
                  value={formData.level}
                  onChange={onChange}
                  className={selectClass}
                >
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              {/* Question Count */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Number of Questions
                </label>

                <select
                  name="count"
                  value={formData.count}
                  onChange={onChange}
                  className={selectClass}
                >
                  {COUNTS.map((count) => (
                    <option key={count} value={count}>
                      {count} Questions
                    </option>
                  ))}
                </select>
              </div>

              {/* Interview Type */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Interview Type
                </label>

                <select
                  name="interviewType"
                  value={formData.interviewType}
                  onChange={onChange}
                  className={selectClass}
                >
                  {TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            {/* Submit Button */}
            <div className="mt-7 flex justify-end border-t border-slate-100 pt-6">
              <button
                type="submit"
                disabled={isGenerating}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
              >
                {isGenerating ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                    Generating Interview...
                  </>
                ) : (
                  <>
                    Start Interview
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13 7l5 5m0 0l-5 5m5-5H6"
                      />
                    </svg>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

        {/* Interview History */}
        <div>

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Interview History
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Review and manage your previous interviews.
              </p>
            </div>

            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
              {sessions.length} Sessions
            </span>
          </div>

          {/* Loading State */}
          {isLoading && sessions.length === 0 ? (
            <div className="flex min-h-52 items-center justify-center rounded-xl border border-slate-200 bg-white">
              <div className="text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600"></div>
                <p className="mt-3 text-sm text-slate-500">
                  Loading your interviews...
                </p>
              </div>
            </div>
          ) : sessions.length === 0 ? (

            /* Empty State */
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-7 w-7"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.6}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 7h8M8 11h8m-8 4h5m-9 5h16a1 1 0 001-1V5a1 1 0 00-1-1H7L4 7v12a1 1 0 001 1z"
                  />
                </svg>
              </div>

              <h3 className="mt-4 text-base font-semibold text-slate-800">
                No interviews yet
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                You haven't created any interview sessions. Start your first
                AI-powered interview to begin practicing.
              </p>

            </div>

          ) : (

            /* Session List */
            <div className="space-y-4">
              {sessions.map((session) => (
                <SessionCard
                  key={session._id}
                  session={session}
                  onClick={viewSession}
                  onDelete={handleDelete}
                />
              ))}
            </div>

          )}

        </div>

      </div>
    </div>
  );
};

export default Dashboard;
