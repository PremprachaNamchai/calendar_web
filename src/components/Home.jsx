import React from "react";
import { useUserAuth } from '../context/UserAuthContext'
import Menu from './Menu'
import Calendar from './Calendar'

function Home() {
    const { user } = useUserAuth();


  return (
    <div className="p-3">
      <Menu />
      <h2>Welcome to Calendar</h2>
      <p>Hi, {user?.email ?? 'guest'}</p>
      <Calendar />
    </div>
  );
}

export default Home