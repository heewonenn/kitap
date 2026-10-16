IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='UX_Books_Organization')
BEGIN
CREATE UNIQUE INDEX UX_Books_Organization ON Books(OrganizationId,Id);
CREATE UNIQUE INDEX UX_Users_Organization ON Users(OrganizationId,Id);
CREATE UNIQUE INDEX UX_Copies_Organization ON Copies(OrganizationId,Id);
ALTER TABLE Copies ADD CONSTRAINT FK_Copies_OrganizationBook FOREIGN KEY(OrganizationId,BookId) REFERENCES Books(OrganizationId,Id);
ALTER TABLE Loans ADD CONSTRAINT FK_Loans_OrganizationCopy FOREIGN KEY(OrganizationId,CopyId) REFERENCES Copies(OrganizationId,Id);
ALTER TABLE Loans ADD CONSTRAINT FK_Loans_OrganizationUser FOREIGN KEY(OrganizationId,UserId) REFERENCES Users(OrganizationId,Id);
ALTER TABLE Reservations ADD CONSTRAINT FK_Reservations_OrganizationUser FOREIGN KEY(OrganizationId,UserId) REFERENCES Users(OrganizationId,Id);
ALTER TABLE Reservations ADD CONSTRAINT FK_Reservations_OrganizationBook FOREIGN KEY(OrganizationId,BookId) REFERENCES Books(OrganizationId,Id);
ALTER TABLE Reservations ADD CONSTRAINT FK_Reservations_OrganizationCopy FOREIGN KEY(OrganizationId,CopyId) REFERENCES Copies(OrganizationId,Id);
ALTER TABLE Reservations ADD CONSTRAINT CK_ReservationState CHECK((Active=1 AND State IN('waiting','ready')) OR (Active=0 AND State IN('completed','expired','cancelled')));
ALTER TABLE Reservations ADD CONSTRAINT CK_ReadyReservation CHECK(State<>'ready' OR (CopyId IS NOT NULL AND ReadyAt IS NOT NULL AND ExpiresAt IS NOT NULL));
END;
