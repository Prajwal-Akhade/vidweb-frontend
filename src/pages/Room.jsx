import { useState, useEffect, useRef, useCallback } from "react";
import { useSocket } from "../context/SocketContext";
window.global = window;
import Peer from "simple-peer";
import {
  Box,
  Typography,
  Button,
  Paper,
  Stack,
  Chip,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Container,
} from "@mui/material";
import CallEndIcon from "@mui/icons-material/CallEnd";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CloseIcon from "@mui/icons-material/Close";
import DeleteIcon from "@mui/icons-material/Delete";
import { useParams, useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

const ACCENT = "#7B2CBF";

export default function Room() {
  const { socket } = useSocket();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [myStream, setmyStream] = useState(null);
  const [receivedFiles, setreceivedFiles] = useState([]);
  const [peers, setPeers] = useState({});
  const peersRef = useRef({});
  const [peerNames, setpeerNames] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);

  const currentVideoRef = useRef(null);
  const myStreamRef = useRef(null);
  const fileInputRef = useRef(null);
  const { roomId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/me`, {
          credentials: "include",
        });
        const data = await res.json();
        setIsAuthenticated(data.status);
      } catch {
        setIsAuthenticated(false);
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  const createPeer = useCallback(
    (targetSocketId, initiator, stream) => {
      const peer = new Peer({ initiator, trickle: false, stream });

      peer.on("signal", (data) => {
        if (initiator) {
          socket.emit("callUser", {
            userToCall: targetSocketId,
            signalData: data,
          });
        } else {
          socket.emit("answerCall", { to: targetSocketId, signal: data });
        }
      });

      peer.on("stream", (remoteStream) => {
        setPeers((prev) => ({
          ...prev,
          [targetSocketId]: {
            ...prev[targetSocketId],
            peer,
            stream: remoteStream,
          },
        }));
      });

      peer.on("error", (err) => {
        console.error("Peer error with", targetSocketId, err);
        removePeer(targetSocketId);
      });

      peer.on("close", () => {
        removePeer(targetSocketId);
      });

      peersRef.current[targetSocketId] = { peer, stream: null };
      setPeers((prev) => ({
        ...prev,
        [targetSocketId]: { peer, stream: null },
      }));

      return peer;
    },
    [socket],
  );

  const removePeer = useCallback((socketId) => {
    const entry = peersRef.current[socketId];
    entry?.peer?.destroy();
    delete peersRef.current[socketId];
    setPeers((prev) => {
      const next = { ...prev };
      delete next[socketId];
      return next;
    });
  }, []);

  const handleAllUsers = useCallback(
    (existingUsers) => {
      if (!myStreamRef.current) return;
      existingUsers.forEach(({ id, name }) => {
        setpeerNames((prev) => ({ ...prev, [id]: name }));
        createPeer(id, true, myStreamRef.current);
      });
    },
    [createPeer],
  );

  const joinUser = useCallback((data) => {
    setpeerNames((prev) => ({ ...prev, [data.id]: data.name || data.email }));
  }, []);

  const answerCall = useCallback(
    (call) => {
      if (!myStreamRef.current) return;
      const peer = createPeer(call.from, false, myStreamRef.current);
      peer.signal(call.signal);
    },
    [createPeer],
  );

  const handleCallAccepted = useCallback(({ signal, from }) => {
    const entry = peersRef.current[from];
    entry?.peer?.signal(signal);
  }, []);

  const handleUserLeft = useCallback(
    ({ id }) => {
      removePeer(id);
    },
    [removePeer],
  );

  const handleRemoteHangUp = useCallback(
    ({ from }) => {
      removePeer(from);
    },
    [removePeer],
  );

  const fileHandler = useCallback((fileData) => {
    setreceivedFiles((prev) => [...prev, fileData]);
  }, []);

  const sendFile = useCallback(
    (file) => {
      if (!file) return;

      const MAX_FILE_SIZE = 10 * 1024 * 1024;
      if (file.size > MAX_FILE_SIZE) {
        alert(
          `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max allowed is ${MAX_FILE_SIZE / 1024 / 1024}MB.`,
        );
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        Object.keys(peersRef.current).forEach((targetId) => {
          socket.emit("file", {
            to: targetId,
            name: file.name,
            type: file.type,
            data: reader.result,
          });
        });
        clearSelectedFile();
      };
      reader.onerror = () => {
        console.error("Failed to read file:", reader.error);
        alert("Something went wrong reading that file. Please try again.");
      };
      reader.readAsDataURL(file);
    },
    [socket],
  );

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0] || null);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeReceivedFile = useCallback((index) => {
    setreceivedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const hangUpAll = useCallback(() => {
    Object.keys(peersRef.current).forEach((id) => {
      socket.emit("hangUp", { to: id });
    });
    Object.values(peersRef.current).forEach((entry) => entry.peer?.destroy());
    peersRef.current = {};
    setPeers({});
  }, [socket]);

  useEffect(() => {
    socket.on("all_users", handleAllUsers);
    socket.on("user_joined", joinUser);
    socket.on("incomingCall", answerCall);
    socket.on("callAccepted", handleCallAccepted);
    socket.on("user_left", handleUserLeft);
    socket.on("hangUp", handleRemoteHangUp);
    socket.on("file", fileHandler);

    return () => {
      socket.off("all_users", handleAllUsers);
      socket.off("user_joined", joinUser);
      socket.off("incomingCall", answerCall);
      socket.off("callAccepted", handleCallAccepted);
      socket.off("user_left", handleUserLeft);
      socket.off("hangUp", handleRemoteHangUp);
      socket.off("file", fileHandler);
    };
  }, [
    socket,
    handleAllUsers,
    joinUser,
    answerCall,
    handleCallAccepted,
    handleUserLeft,
    handleRemoteHangUp,
    fileHandler,
  ]);

  useEffect(() => {
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true,
        });
        setmyStream(stream);
        myStreamRef.current = stream;

        let email = "guest@gmail.com";
        let name = "Guest";
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/me`, {
            credentials: "include",
          });
          const data = await res.json();
          if (data.status) {
            email = data.user.email;
            name = data.user.name;
          }
        } catch (fetchErr) {
          console.log("could not fetch logged-in user:", fetchErr);
        }
        socket.emit("join-room", { email, name, room: roomId });
      } catch (err) {
        console.log("could not access the camera/mic:", err);
        alert("Camera/microphone access is required to join the call.");
      }
    })();
  }, [socket]);

  useEffect(() => {
    if (currentVideoRef.current && myStream) {
      currentVideoRef.current.srcObject = myStream;
    }
  }, [myStream]);

  useEffect(() => {
    return () => {
      myStreamRef.current?.getTracks().forEach((track) => track.stop());
      Object.values(peersRef.current).forEach((entry) => entry.peer?.destroy());
    };
  }, []);

  if (!authChecked) return <p>Loading...</p>;
  if (!isAuthenticated) {
    window.location.href = "/login";
    return null;
  }

  const remoteEntries = Object.entries(peers);

  return (
    <Box sx={{ bgcolor: "#F7F5FA", minHeight: "calc(100vh - 64px)", py: 4 }}>
      <Container maxWidth="lg">
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 3 }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate("/home")}
              color="inherit"
              sx={{ textTransform: "none" }}
            >
              Back
            </Button>
            <Box>
              <Typography variant="h5" fontWeight={600}>
                Room {roomId}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {remoteEntries.length > 0
                  ? `${remoteEntries.length} peer(s) connected`
                  : "Waiting for peers..."}
              </Typography>
            </Box>
          </Stack>
          {remoteEntries.length > 0 && (
            <Button
              variant="contained"
              color="error"
              startIcon={<CallEndIcon />}
              onClick={() => {
                hangUpAll();
                navigate("/home");
              }}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              Hang Up
            </Button>
          )}
        </Stack>

        {myStream && (
          <Paper
            elevation={0}
            sx={{
              p: 2,
              mb: 3,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              variant="subtitle2"
              color="text.secondary"
              sx={{ mb: 1 }}
            >
              You
            </Typography>
            <Box
              sx={{
                borderRadius: 2,
                overflow: "hidden",
                maxWidth: 400,
                bgcolor: "#000",
              }}
            >
              <video
                ref={currentVideoRef}
                autoPlay
                muted
                playsInline
                style={{ width: "100%", display: "block" }}
              />
            </Box>

            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              sx={{ mt: 2 }}
            >
              <Button
                component="label"
                variant="outlined"
                startIcon={<AttachFileIcon />}
                sx={{
                  color: ACCENT,
                  borderColor: ACCENT,
                  textTransform: "none",
                  "&:hover": { borderColor: "#5E1F99", bgcolor: "#F3E9FB" },
                }}
              >
                Attach file (max 10MB)
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  onChange={handleFileChange}
                />
              </Button>

              {selectedFile && (
                <Chip
                  label={selectedFile.name}
                  onDelete={clearSelectedFile}
                  deleteIcon={<CloseIcon />}
                  sx={{ maxWidth: 200 }}
                />
              )}

              {selectedFile && (
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => sendFile(selectedFile)}
                  sx={{
                    bgcolor: ACCENT,
                    "&:hover": { bgcolor: "#5E1F99" },
                    textTransform: "none",
                  }}
                >
                  Send
                </Button>
              )}
            </Stack>
          </Paper>
        )}

        <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
          Remote Streams
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 4 }}>
          {remoteEntries.length === 0 && (
            <Typography color="text.secondary">
              No one else has joined yet.
            </Typography>
          )}
          {remoteEntries.map(([id, { stream }]) =>
            stream ? (
              <RemoteVideo key={id} stream={stream} name={peerNames[id]} />
            ) : null,
          )}
        </Box>

        {receivedFiles.length > 0 && (
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
              Received Files
            </Typography>
            <List dense>
              {receivedFiles.map((f, i) => (
                <ListItem
                  key={i}
                  secondaryAction={
                    <IconButton
                      edge="end"
                      onClick={() => removeReceivedFile(i)}
                      size="small"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  }
                >
                  <ListItemText
                    primary={
                      <a
                        href={f.data}
                        download={f.name}
                        style={{ color: ACCENT }}
                      >
                        {f.name}
                      </a>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        )}
      </Container>
    </Box>
  );
}

function RemoteVideo({ stream, name }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 2,
        overflow: "hidden",
        border: "1px solid",
        borderColor: "divider",
        width: 260,
      }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        style={{ width: "100%", display: "block", background: "#000" }}
      />
      <Typography
        variant="body2"
        sx={{ p: 1, textAlign: "center", color: "text.secondary" }}
      >
        {name || "Guest"}
      </Typography>
    </Paper>
  );
}
