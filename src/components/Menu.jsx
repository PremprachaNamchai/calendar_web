import React, { useState } from "react";
import { useNavigate } from 'react-router-dom'
import { useUserAuth } from '../context/UserAuthContext'
import { Button, Offcanvas, ListGroup } from 'react-bootstrap'

function Menu() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { logOut, user } = useUserAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logOut();
      navigate('/');
    } catch (err) {
      console.log(err?.message ?? err);
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setMenuOpen(true)}
        aria-controls="main-menu"
        aria-expanded={menuOpen}
      >
        ☰ Menu
      </Button>

      <Offcanvas
        id="main-menu"
        show={menuOpen}
        onHide={() => setMenuOpen(false)}
        placement="start"
        backdrop
        scroll
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>Menu</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <ListGroup variant="flush">
            <ListGroup.Item
              action
              onClick={() => { navigate('/home'); setMenuOpen(false); }}>
              Coming soon
            </ListGroup.Item>
            <ListGroup.Item
              action
              onClick={() => { navigate('/home'); setMenuOpen(false); }}>
              Coming soon
            </ListGroup.Item>
            <ListGroup.Item
              action
              onClick={() => { navigate('/home'); setMenuOpen(false); }}>
              Coming soon
            </ListGroup.Item>
            <ListGroup.Item
              action
              onClick={() => { navigate('/home'); setMenuOpen(false); }}>
              Coming soon
            </ListGroup.Item>
          </ListGroup>

          <hr />

          <Button onClick={handleLogout} variant="danger" className="w-100">
            Logout
          </Button>
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
}

export default Menu;
