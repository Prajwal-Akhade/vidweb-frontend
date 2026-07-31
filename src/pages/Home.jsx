import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Stack,
  Container,
  Divider,
} from "@mui/material";
import VideoCallIcon from "@mui/icons-material/VideoCall";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";

const ACCENT = "#7B2CBF";

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [joinRoomId, setJoinRoomId] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/me`, {
          credentials: "include",
        });
        const data = await res.json();
        if (data.status) setUser(data.user);
      } catch {
        setUser(null);
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (authChecked && !user) navigate("/login");
  }, [authChecked, user, navigate]);

  if (!authChecked) return <p>Loading...</p>;
  if (!user) return null;

  const extractRoomId = (input) => {
    const trimmed = input.trim();
    if (trimmed.includes("/room/")) {
      return trimmed.split("/room/").pop().split(/[/?#]/)[0];
    }
    return trimmed;
  };

  const handleCreateMeeting = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/meetings`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.status) navigate(`/room/${data.roomId}`);
    } catch (err) {
      console.error("Could not create meeting:", err);
    }
  };

  const handleJoinMeeting = () => {
    if (joinRoomId.trim()) {
      navigate(`/room/${extractRoomId(joinRoomId)}`);
    }
  };

  const handleLogout = async () => {
    await fetch(`${import.meta.env.VITE_API_URL}/logout`, {
      method: "POST",
      credentials: "include",
    });
    navigate("/login");
  };

  return (
    <Box sx={{ bgcolor: "#F7F5FA", minHeight: "calc(100vh - 64px)", py: 6 }}>
      <Container maxWidth="sm">
        <Typography variant="h4" fontWeight={600} gutterBottom>
          Welcome, {user.name}
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          Start a new meeting or join one with a room ID or link.
        </Typography>

        <Stack spacing={3}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={2}
              sx={{ mb: 2 }}
            >
              <VideoCallIcon sx={{ color: ACCENT }} />
              <Typography variant="h6">Start a new meeting</Typography>
            </Stack>
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={handleCreateMeeting}
              sx={{
                bgcolor: ACCENT,
                "&:hover": { bgcolor: "#5E1F99" },
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Create Meeting
            </Button>
          </Paper>

          {/* Join Meeting */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={2}
              sx={{ mb: 2 }}
            >
              <LoginIcon sx={{ color: ACCENT }} />
              <Typography variant="h6">Join a meeting</Typography>
            </Stack>
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                placeholder="Enter room ID or paste link"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value)}
                size="small"
              />
              <Button
                variant="outlined"
                onClick={handleJoinMeeting}
                sx={{
                  color: ACCENT,
                  borderColor: ACCENT,
                  textTransform: "none",
                  fontWeight: 600,
                  "&:hover": { borderColor: "#5E1F99", bgcolor: "#F3E9FB" },
                }}
              >
                Join
              </Button>
            </Stack>
          </Paper>
        </Stack>

        <Divider sx={{ my: 4 }} />

        <Button
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          color="inherit"
          sx={{ textTransform: "none" }}
        >
          Log out
        </Button>
      </Container>
    </Box>
  );
}
