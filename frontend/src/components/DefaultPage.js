import React from "react";

export default class DefaultPage extends React.Component {
  render() {
    return (
      <div style={{ padding: "20px", fontSize: "larger" }}>
        <div style={{ fontSize: "larger" }}>
          Welcome to <b>WatchCast</b> by{" "}
          <a href="mailto:faithbit@gmail.com">Aryeh Tuchfeld</a>.
        </div>
        <div>Page Doesn't Exist.</div>
        <div style={{ paddingTop: "4px" }}>
          <img src="/images/WC_Logo.png" alt="WatchCast Logo" />
        </div>
      </div>
    );
  }
}
