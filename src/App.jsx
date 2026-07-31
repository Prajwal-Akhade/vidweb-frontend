import React from "react";
import LandingPage from "./pages/landingpage";
import SignUp from "./pages/Authentication";
import LogIn from "./pages/Login";
import Home from "./pages/Home";
import Navbar from "./Navbar";
import { Routes, Route } from "react-router-dom";
import Room from "./pages/Room";
import { SocketProvider } from "./context/SocketContext";

function App() {
  return (
    <SocketProvider>
      <div>
        <Navbar />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/login" element={<LogIn />} />
          <Route path="/room/:roomId" element={<Room />} />
          <Route path="/home" element={<Home />} />
        </Routes>
      </div>
    </SocketProvider>
  );
}

export default App;
