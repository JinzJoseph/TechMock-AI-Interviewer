import asyncHandler from "express-async-handler";
import Session from "../models/sessionModel.js";
import fetch from "node-fetch";
import fs from "fs";

import FormData from "form-data";
import mongoose from "mongoose";

const AI_SERVICE_URL = "http://localhost:8000";
// Push a socket update to a specific user
const pushSocketUpdate = (
  io,
  userId,
  sessionId,
  status,
  message,
  session = null,
) => {
  io.to(userId.toString()).emit("sessionUpdate", {
    sessionId,
    status,
    message,
    session,
  });
};

// createSession is to create an interview session, generate interview questions using a Python AI service, save those questions in MongoDB, and notify the React frontend using Socket.IO.

// First, it receives the interview details (role, level, interview type, and question count) from the frontend and validates the input. It then creates a new session in MongoDB with the status pending.
// Next, it retrieves the Socket.IO instance and immediately sends an HTTP 202 response to the frontend. An asynchronous background task then starts generating questions without making the user wait.
// The backend sends a POST request using fetch() to the Python AI microservice. After receiving the generated questions, it uses map() to structure them as coding or oral questions and saves them in MongoDB. The session status is updated to in-progress.
// Finally, Socket.IO sends a QUESTIONS_READY notification to the frontend. If an error occurs, the session status becomes failed, and a GENERATION_FAILED notification is sent.

// Receive data → Validate → Create session → Respond immediately → Generate AI questions → Save to MongoDB → Notify frontend using Socket.IO.

export const createSession = asyncHandler(async (req, res) => {
    const { role, level, interviewType, count } = req.body;
    const userId = req.user._id;

    if (!role || !level || !interviewType || !count) {
        res.status(400);
        throw new Error('Please specify role, level, interview type, and question count.');
    }

    // 1. Create the session placeholder in MongoDB
    let session = await Session.create({
        user: userId,
        role,
        level,
        interviewType,
        status: 'pending',
    });

    const io = req.app.get('io');

    // 2. Immediately respond to the client (Latency Management)
    res.status(202).json({
        message: 'Session created. Generating questions asynchronously...',
        sessionId: session._id,
        status: 'processing',
    });

    // --- ASYNCHRONOUS BACKGROUND TASK START ---

    // Using a self-executing async function to run the process in the background
    (async () => {
        try {
            // A. Notify the user via Socket.io that processing has started
            pushSocketUpdate(io, userId, session._id, 'AI_GENERATING_QUESTIONS', `Generating ${count} questions for ${role}...`);

            // B. Call the Python AI Microservice
            // backend/controllers/sessionController.js inside createSession
            const aiResponse = await fetch(`${AI_SERVICE_URL}/generate-questions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    role,
                    level,
                    count,
                    interview_type: interviewType // ADD THIS LINE
                }),
            });

            if (!aiResponse.ok) {
                // If the AI service returns a non-200 status
                const errorBody = await aiResponse.text();
                throw new Error(`AI Service error: ${aiResponse.status} - ${errorBody}`);
            }

            const aiData = await aiResponse.json();
            const codingCount = interviewType === 'coding-mix' ? Math.floor(count * 0.2) : 0;
            // C. Map the raw questions into the structured Mongoose sub-document format
            const questionsArray = aiData.questions.map((qText, index) => ({
                questionText: qText,
                questionType: index < codingCount ? 'coding' : 'oral',
                isEvaluated: false,
                isSubmitted: false,
            }));

            // D. Update the session in MongoDB
            session.questions = questionsArray;
            session.status = 'in-progress';
            await session.save();

            // E. Push final result back to the client via Socket.io
            pushSocketUpdate(io, userId, session._id, 'QUESTIONS_READY', 'Questions generated successfully. Starting session.', session);

        } catch (error) {
            console.error(`Session Creation Failure for ${session._id}:`, error.message);

            // F. Handle failure: Update status and notify client
            session.status = 'failed';
            await session.save();
            pushSocketUpdate(io, userId, session._id, 'GENERATION_FAILED', `Question generation failed. Reason: ${error.message}.`);
        }
    })();
});

// find all session for the logged in user
export const getSession = asyncHandler(async (req, res) => {
  try {
    const userId = req.user._id;
    const sessions = await Session.find({ user: userId }).sort({
      createdAt: -1,
    });
    res.status(200).json(sessions);
  } catch (error) {
    console.log("Something went wrong....");
  }
});

// find all session by id and ensure it belongs to the logged in user
export const getSessionById = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const session = await Session.findOne({ _id: id, user: req.user._id });
    console.log("session" + session);
    if (!session) {
      res
        .status(404)
        .json({ message: "Session not found or does not belong to the user" });
    } else {
      res.status(200).json(session);
    }
  } catch (error) {
    console.log("something wwent wrong.....");
  }
});

// delete a session by id and ensure it belongs to the logged in user
export const deleteSession = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const session = await Session.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });
    if (!session) {
      res
        .status(404)
        .json({ message: "Session not found or does not belong to the user" });
    } else {
      res.status(200).json({ message: "Session deleted successfully" });
    }
  } catch (error) {
    console.log("Something went wrong.....");
  }
});

// function receives the user's audio or coding answer and retrieves the corresponding interview session and question from MongoDB. If an audio answer is provided, it converts the audio into text using the Python AI service. Next, it sends the question and user's answer to the AI evaluation service to generate technical scores, confidence scores, feedback, and an ideal answer. The evaluation results are saved in MongoDB. Finally, it checks whether all questions have been evaluated, calculates the overall score if the interview is completed, and sends real-time evaluation updates to the frontend using Socket.IO

// export const evaluateAnswerAsync = asyncHandler(
//   async (io, userId, sessionId, questionIdx, audioFilePath, codeSubmission) => {
//     let transcription = "";
//     const questionIndex =
//       typeOf(questionIdx) === "string" ? parseInt(questionIdx) : questionIdx;

//     const session = await Session.findById(sessionId);
//     if (!session) {
//       console.log("Session not found");
//       return;
//     }
//     const question = session.questions[questionIndex];
//     if (!question) {
//       // updates to client by socket io
//       pushSocketUpdate(
//         io,
//         userId,
//         sessionId,
//         "EVALUATION_FAILED",
//         `Question at index ${questionIndex} not found`,
//       );
//       return;
//     }
//     // cconverting the audio into text
//     if (audioFilePath) {
//       try {
//         pushSocketUpdate(
//           io,
//           userId,
//           sessionId,
//           "EVALUATION_IN_PROGRESS",
//           "Converting audio to text...",
//         );
//         const fromData = new FormData();
//         fromData.append("audio", fs.createReadStream(audioFilePath));
//         const transcriptionResponse = await fetch(
//           `${AI_SERVICE_URL}/transcribe-audio`,
//           {
//             method: "POST",
//             body: fromData,
//           },
//         );
//         if (!transcriptionResponse.ok) {
//           throw new Error("Audio transcription failed");
//         }
//         const transcription = await transcriptionResponse.json();
//       } catch (error) {
//         console.log(error);
//       } finally {
//         if (audioFilePath && fs.existsSync(audioFilePath))
//           fs.unlinkSync(audioFilePath);
//       }
//     }

//     //  AI evaluation service

//     try {
//       pushSocketUpdate(
//         io,
//         userId,
//         sessionId,
//         "EVALUATION_IN_PROGRESS",
//         "Evaluating answer...",
//       );
//       const evalResponse = await fetch(`${AI_SERVICE_URL}/evaluate-answer`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           question: question.questionText,
//           question_type: question.questionType,
//           role: session.role,
//           level: session.level,
//           user_answer: transcription || codeSubmission,
//           user_code: code || " ",
//         }),
//       });
//       if (!evalResponse) {
//         throw new Error("Evaluation service failed");
//       }
//       const evalData = await evalResponse.json();

//       // store them strictly in their respective fields

//       question.userAnswerText = transcription;
//       question.userSubmittedCode = answer || " ";

//       question.technicalScore = evalData.technicalScore;
//       question.confidenceScore = evalData.confidenceScore;
//       question.aiFeedback = evalData.aiFeedback;
//       question.idealAnswer = evalData.idealAnswer;
//       question.isEvaluated = true;

//       // check if all question in the entire session are now evaluated
//       const allQuestionEvaluted = session.question.every((q) => q.isEvaluated);
//       if (session.status === "completed" || allQuestionEvaluted) {
//         const scoreSummary = await calculateOverallScore(sessionId);

//         session.overallScore = scoreSummary.overallScore || 0;
//         session.metrics = {
//           avgTechnical: scoreSummary.avgTechnical,
//           avgConfidence: scoreSummary.avgConfidence,
//         };

//         if (allQuestionEvaluted) {
//           session.status = "completed";
//           session.endTime = session.endTime || new Date();
//         }

//         // Save the session (includes question update + global score update)
//         await session.save();

//         pushSocketUpdate(
//           io,
//           userId,
//           sessionId,
//           "SESSION_COMPLETED",
//           "Scores finalized.",
//           session,
//         );
//       } else {
//         // Normal behavior: User is still in the interview
//         await session.save();
//         pushSocketUpdate(
//           io,
//           userId,
//           sessionId,
//           "EVALUATION_COMPLETE",
//           `Feedback for Q${questionIdx + 1} is ready!`,
//           session,
//         );
//       }
//     } catch (error) {
//       console.error(`Evaluation Error: ${error.message}`);
//       pushSocketUpdate(
//         io,
//         userId,
//         sessionId,
//         "EVALUATION_FAILED",
//         `Evaluation failed.`,
//         session,
//       );
//     }
//   },
// );




// Evaluate interview answer
export const evaluateAnswerAsync = async (
  io,
  userId,
  sessionId,
  questionIdx,
  audioFilePath,
  codeSubmission
) => {
  let transcription = "";

  const questionIndex = Number(questionIdx);
  const codeText =
    typeof codeSubmission === "string" ? codeSubmission : "";

  try {
    // 1. Validate question index
    if (
      !Number.isInteger(questionIndex) ||
      questionIndex < 0
    ) {
      throw new Error("Invalid question index");
    }

    // 2. Get session
    const session = await Session.findById(sessionId);

    if (!session) {
      throw new Error("Interview session not found");
    }

    // 3. Get question
    const question = session.questions[questionIndex];

    if (!question) {
      pushSocketUpdate(
        io,
        userId,
        sessionId,
        "EVALUATION_FAILED",
        `Question at index ${questionIndex} not found`
      );

      return;
    }

    // 4. Convert audio into text
    if (audioFilePath) {
      try {
        pushSocketUpdate(
          io,
          userId,
          sessionId,
          "EVALUATION_IN_PROGRESS",
          "Converting audio to text..."
        );

        // Read audio file
        const audioBuffer = await fs.promises.readFile(
          audioFilePath
        );

        // Create multipart form data
        const formData = new FormData();

        formData.append(
          "audio",
          new Blob([audioBuffer], {
            type: "audio/webm",
          }),
          path.basename(audioFilePath)
        );

        // Send audio to transcription service
        const transcriptionResponse = await fetch(
          `${AI_SERVICE_URL}/transcribe-audio`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!transcriptionResponse.ok) {
          const errorText = await transcriptionResponse.text();

          throw new Error(
            `Transcription failed: ${errorText}`
          );
        }

        const transcriptionData =
          await transcriptionResponse.json();

        transcription =
          transcriptionData.transcription ||
          transcriptionData.text ||
          "";

        if (!transcription.trim()) {
          throw new Error(
            "Transcription service returned empty text"
          );
        }

        console.log("Transcription:", transcription);

      } finally {
        // Delete temporary audio file
        if (
          audioFilePath &&
          fs.existsSync(audioFilePath)
        ) {
          await fs.promises.unlink(audioFilePath);
        }
      }
    }

    // 5. Validate answer
    if (!transcription.trim() && !codeText.trim()) {
      throw new Error("No answer provided for evaluation");
    }

    // 6. Start AI evaluation
    pushSocketUpdate(
      io,
      userId,
      sessionId,
      "EVALUATION_IN_PROGRESS",
      "Evaluating your answer..."
    );

    const evalResponse = await fetch(
      `${AI_SERVICE_URL}/evaluate-answer`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: question.questionText,
          question_type: question.questionType,
          role: session.role,
          level: session.level,

          // Spoken answer
          user_answer: transcription || codeText,

          // Code answer
          user_code: codeText || "",
        }),
      }
    );

    // 7. Check evaluation response
    if (!evalResponse.ok) {
      const errorText = await evalResponse.text();

      throw new Error(
        `Evaluation service failed: ${errorText}`
      );
    }

    const evalData = await evalResponse.json();

    console.log("AI Evaluation:", evalData);

    // 8. Validate AI response
    if (
      evalData.technicalScore === undefined ||
      evalData.confidenceScore === undefined
    ) {
      throw new Error(
        "Invalid evaluation response from AI service"
      );
    }

    // 9. Store answer and evaluation
    question.userAnswerText = transcription || "";
    question.userSubmittedCode = codeText || "";

    question.technicalScore =
      Number(evalData.technicalScore) || 0;

    question.confidenceScore =
      Number(evalData.confidenceScore) || 0;

    question.aiFeedback = evalData.aiFeedback || "";
    question.idealAnswer = evalData.idealAnswer || "";

    question.isSubmitted = true;
    question.isEvaluated = true;

    // 10. Check whether all questions are evaluated
    const allQuestionsEvaluated =
      session.questions.length > 0 &&
      session.questions.every((q) => q.isEvaluated);

    // Save question evaluation first
    await session.save();

    // 11. Calculate overall score when all questions are evaluated
    if (allQuestionsEvaluated) {
      const scoreSummary =
        await calculateOverallScore(sessionId);

      session.overallScore =
        scoreSummary.overallScore || 0;

      session.metrics = {
        avgTechnical: scoreSummary.avgTechnical || 0,
        avgConfidence: scoreSummary.avgConfidence || 0,
      };

      session.status = "completed";
      session.endTime = session.endTime || new Date();

      await session.save();

      // Notify frontend
      pushSocketUpdate(
        io,
        userId,
        sessionId,
        "SESSION_COMPLETED",
        "Interview completed. Your final scores are ready.",
        session
      );

    } else {
      // 12. Only this question has been evaluated
      pushSocketUpdate(
        io,
        userId,
        sessionId,
        "EVALUATION_COMPLETE",
        `Feedback for Q${questionIndex + 1} is ready!`,
        session
      );
    }

    console.log(
      `Question ${questionIndex + 1} evaluated successfully`
    );

  } catch (error) {
    console.error(
      "Evaluation Error:",
      error.message
    );

    pushSocketUpdate(
      io,
      userId,
      sessionId,
      "EVALUATION_FAILED",
      error.message || "Answer evaluation failed."
    );

  }
};

// export const submitAnswer = asyncHandler(async (req, res) => {
//   try {
//     const sessionId = req.params.id;
//     const { questionId, answer } = req.body;
//     const userId = req.user._id;

//     const session = await Session.findOne({ _id: sessionId, user: userId });
//     if (!session) {
//       res
//         .status(404)
//         .json({ message: "Session not found or does not belong to the user" });
//       return;
//     }

//     const questionIndex = parseInt(questionId);
//     const question = session.question[questionIndex];
//     if (!question) {
//       res.status(404).json({ message: "Question not found" });
//     }

//     // if there any audio file have
//     let audioFilePath = null;
//     if (req.file) {
//       audioFilePath = path.join(process.cwd(), req.file.path);
//     }

//     const codeSubmission = answer;

//     question.isSubmitted = true;
//     await session.save();

//     res.status(200).json({ message: "Answer submitted successfully" });

//     const io = req.app.get("io");

//     evaluateAnswerAsync(
//       io,
//       userId,
//       sessionId,
//       questionIndex,
//       audioFilePath,
//       codeSubmission,
//     );
//   } catch (error) {
//     console.log("Something went wrong...");
//   }
// });


// export const submitAnswer = asyncHandler(async (req, res) => {
//   let audioFilePath = null;

//   try {
//     // 1. Get request data
//     const sessionId = req.params.id;
//     const userId = req.user._id;

//     const questionIndex = Number(req.body.questionIndex);

//     const codeSubmission = req.body.code || "";
// console.log("Req.body"+req)
//     // 2. Validate question index
//     if (
//       !Number.isInteger(questionIndex) ||
//       questionIndex < 0
//     ) {
//       return res.status(400).json({
//         message: "Invalid question index",
//       });
//     }

//     // 3. Find session belonging to user
//     const session = await Session.findOne({
//       _id: sessionId,
//       user: userId,
//     });

//     if (!session) {
//       return res.status(404).json({
//         message: "Session not found or does not belong to the user",
//       });
//     }

//     // 4. Find question
//     const question = session.questions[questionIndex];

//     if (!question) {
//       return res.status(404).json({
//         message: "Question not found",
//       });
//     }

//     // 5. Prevent duplicate submission
//     if (question.isSubmitted) {
//       return res.status(400).json({
//         message: "This question has already been submitted",
//       });
//     }

//     // 6. Get audio file if available
//     if (req.file) {
//       audioFilePath = path.resolve(req.file.path);
//     }
//     console.log(audioFilePath)

//     // 7. Validate answer
//     if (!codeSubmission.trim() && !audioFilePath) {
//       return res.status(400).json({
//         message: "Please provide code or an audio answer",
//       });
//     }

//     // 8. Mark question as submitted
//     question.isSubmitted = true;

//     await session.save();

//     // 9. Send response immediately
//     res.status(200).json({
//       success: true,
//       message: "Answer submitted successfully",
//       questionIndex,
//     });

//     // 10. Start background AI evaluation
//     const io = req.app.get("io");

//     evaluateAnswerAsync(
//       io,
//       userId,
//       sessionId,
//       questionIndex,
//       audioFilePath,
//       codeSubmission
//     ).catch((error) => {
//       console.error("Background evaluation error:", error);
//     });

//   } catch (error) {
//     console.error("Submit Answer Error:", error);

//     // Remove uploaded file if submission failed
//     if (audioFilePath && fs.existsSync(audioFilePath)) {
//       await fs.promises.unlink(audioFilePath).catch(console.error);
//     }

//     if (!res.headersSent) {
//       return res.status(500).json({
//         success: false,
//         message: "Failed to submit answer",
//         error: error.message,
//       });
//     }
//   }
// });

 export const submitAnswer = asyncHandler(async (req, res) => {
    const sessionId = req.params.id;
    const { questionIndex, code } = req.body; // Remove submissionType if not strictly needed
    const userId = req.user._id;

    const session = await Session.findById(sessionId);

    if (!session || session.user.toString() !== userId.toString()) {
        res.status(404);
        throw new Error('Session not found or user unauthorized.');
    }

    const questionIdx = parseInt(questionIndex, 10);
    const question = session.questions[questionIdx];

    if (!question) {
        res.status(400);
        throw new Error(`Question at index ${questionIdx} not found.`);
    }

    // console.log("req.file"+req.file)
    // --- NEW UNIFIED LOGIC ---
    let audioFilePath = null;
    if (req.file) {
        audioFilePath = path.join(process.cwd(), req.file.path);
    }

    // We no longer error out if one is missing; 
    // we take whatever is provided (audio, code, or both).
    const codeSubmission = code || null;

    // 1. Update status in DB
    question.isSubmitted = true;
    await session.save();

    // 2. Respond immediately
    res.status(202).json({
        message: 'Answer received. Processing asynchronously...',
        status: 'received',
    });

    const io = req.app.get('io');

    // 3. Start AI processing with BOTH potential inputs
    evaluateAnswerAsync(io, userId, sessionId, questionIdx, audioFilePath, codeSubmission);
});


export const calculateOverallScore = async (sessionId) => {
  const results = await Session.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(sessionId) } },
    { $unwind: "$questions" },
    // REMOVED: { $match: { 'questions.isSubmitted': true } }
    // We now keep all questions to ensure they are part of the average.
    {
      $group: {
        _id: "$_id",
        // If a question is evaluated, use its score; otherwise, use 0.
        avgTechnical: {
          $avg: {
            $cond: [
              { $eq: ["$questions.isEvaluated", true] },
              "$questions.technicalScore",
              0,
            ],
          },
        },
        avgConfidence: {
          $avg: {
            $cond: [
              { $eq: ["$questions.isEvaluated", true] },
              "$questions.confidenceScore",
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        // Overall score is the average of the technical and confidence averages across ALL questions.
        overallScore: {
          $round: [{ $avg: ["$avgTechnical", "$avgConfidence"] }, 0],
        },
        avgTechnical: { $round: ["$avgTechnical", 0] },
        avgConfidence: { $round: ["$avgConfidence", 0] },
      },
    },
  ]);

  return results[0] || { overallScore: 0, avgTechnical: 0, avgConfidence: 0 };
};

export const endSession = asyncHandler(async (req, res) => {
  const sessionId = req.params.id;
  const userId = req.user._id;

  const session = await Session.findById(sessionId);

  if (!session || session.user.toString() !== userId.toString()) {
    res.status(404);
    throw new Error("Session not found or user unauthorized.");
  }
  const isProcessing = session.questions.some(
    (q) => q.isSubmitted && !q.isEvaluated,
  );
  if (isProcessing) {
    res.status(400);
    throw new Error("Cannot end interview while AI is processing answers.");
  }
  if (session.status === "completed") {
    res.status(400);
    throw new Error("Session is already completed.");
  }

  // Calculate scores for evaluated questions
  const scoreSummary = await calculateOverallScore(sessionId);

  session.overallScore = scoreSummary.overallScore || 0;
  session.status = "completed";
  session.endTime = new Date();
  session.metrics = {
    avgTechnical: scoreSummary.avgTechnical,
    avgConfidence: scoreSummary.avgConfidence,
  };

  await session.save();

  const io = req.app.get("io");
  pushSocketUpdate(
    io,
    userId,
    sessionId,
    "SESSION_COMPLETED",
    "Interview session ended early.",
    session,
  );

  res.json({ message: "Session ended successfully.", session });
});
