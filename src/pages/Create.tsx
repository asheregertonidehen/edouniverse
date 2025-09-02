import React from 'react';

const Create: React.FC = () => {
  return (
    <div className="page-content">
      <h1>Create</h1>
      <p>Create your own language learning content and exercises.</p>
      <div className="content-section">
        <h2>Create New Content</h2>
        <div className="create-options">
          <button className="create-button">Create Flashcards</button>
          <button className="create-button">Create Quiz</button>
          <button className="create-button">Create Study Set</button>
          <button className="create-button">Upload Audio</button>
        </div>
      </div>
    </div>
  );
};

export default Create;
