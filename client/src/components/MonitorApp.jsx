import React, { Component } from "react";
import Notifications from "./Notifications.jsx";
import EnableAudio from "./EnableAudio.jsx";
import "./global.js";
import WSUtils from "./WebSocketsUtils.jsx";

class MonitorApp extends Component {
  constructor(props) {
    super(props);
    this.enable_audio_ref = React.createRef();
    this.state = {
      status_txt: "Connecting...",
      status_color: "limegreen",
      rooms_status: {},
      show_permit_button: true,
      txt_bg_color: "green",
    };
  }

  ws_utils = new WSUtils(this, this, "/Monitor/");

  componentDidMount() {
    this.Notifications = new Notifications(this);
    this.Notifications.app = this;
    this.Notifications.check_playAudio(this.enable_audio_ref.current);
    this.Notifications.get_notifications_permission();
    this.ws_utils.connect_ws(this.ws_utils);
  }

  componentWillUnmount() {
    this.ws_utils.disconnect_ws(this.ws_utils);
  }

  do_on_connect() {}

  render() {
    return (
      <React.Fragment>
        <EnableAudio ref={this.enable_audio_ref} main_app={this} />
        <div style={{ color: "black" }}>
          status:{" "}
          <span
            style={{
              background: this.state.status_color,
              padding: "4px",
              fontWeight: "bold",
            }}
          >
            {this.state.status_txt}
          </span>
        </div>
        {Object.keys(this.state.rooms_status).map((room_title) => {
          const roomRaw = this.state.rooms_status[room_title];
          const users = Array.isArray(roomRaw)
            ? roomRaw
            : roomRaw
              ? Object.values(roomRaw)
              : [];
          return (
            <div key={room_title}>
              <a
                style={{ cursor: "pointer" }}
                target="_blank"
                rel="noreferrer"
                href={
                  room_title == "/Monitor/"
                    ? "/monitor"
                    : room_title == "Proximity_Search"
                      ? "/tnc"
                      : "/comments?title=" + encodeURIComponent(room_title)
                }
              >
                {room_title}
              </a>{" "}
              ({users.length}):{" "}
              {users.map((u, i) => (
                <span key={i}>
                  {i === 0 ? "" : " "}
                  <span style={{ background: "pink" }}>
                    {u.name == "" || u.name == undefined ? u.ip : u.name}
                  </span>
                </span>
              ))}
            </div>
          );
        })}
      </React.Fragment>
    );
  }
}

export default MonitorApp;
