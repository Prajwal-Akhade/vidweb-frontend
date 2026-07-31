import React from "react";
import sideImg from "../assets/images/sideimgrounded.avif";
import backimg from "../assets/images/backgroundimg.jpg";
import { useNavigate } from "react-router-dom";
import Room from "./Room";

function LandingPage() {
  const navigate = useNavigate();
  return (
    <div
      className="container-fluid"
      style={{
        backgroundImage: `url(${backimg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        minHeight: "100vh",
        margin: "0",
        padding: "0",
      }}
    >
      <div className="row">
        <div className="col-6 mt-5">
          <img
            src={sideImg}
            alt="side img"
            style={{ width: "80%", marginTop: "8rem", marginLeft: "4rem" }}
          ></img>
        </div>
        <div
          className="col-6"
          style={{ background: "transparent", padding: "30px" }}
        >
          <div style={{ marginTop: "16rem" }}>
            <h2
              style={{
                textAlign: "center",
                color: "white",
                fontSize: "2.5rem",
              }}
            >
              Start Your Video Conversation
            </h2>
            <h2 style={{ textAlign: "center", color: "white" }}>With Us</h2>
          </div>
          <button
            type="button"
            className="btn btn-danger mt-3"
            onClick={() => {
              navigate("/login");
            }}
            style={{
              width: "50%",
              height: "55px",
              marginLeft: "12rem",
              borderRadius: "8rem",
            }}
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;
